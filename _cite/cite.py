"""
cite process to convert sources and metasources into full citations
"""

import traceback
from importlib import import_module
from pathlib import Path
from tempfile import NamedTemporaryFile
from diskcache import Cache
from dotenv import load_dotenv
from nhml import ExcludedPublication, SOURCE_FILE, fetch_citation, normalize_doi
from util import *


# load environment variables
load_dotenv()


# save errors/warnings for reporting at end
errors = []
warnings = []

output_file = Path("_data/citations.yaml")
crossref_cache = Cache("_cite/.crossref-cache")
cache_lifetime = 45 * 24 * 60 * 60
exclusion_lifetime = 7 * 24 * 60 * 60
citation_fields = {
    "id", "title", "authors", "highlight_authors", "publisher", "date", "link",
    "type", "nhml_publication", "volume", "issue", "page", "article-number",
}

previous_citations = load_data(output_file) if output_file.exists() else []
previous_nhml = {
    normalize_doi(citation["id"]): citation
    for citation in previous_citations
    if citation.get("nhml_publication") is True and citation.get("file") == SOURCE_FILE
}

# Bootstrap only on a cache miss across runs. Existing generated records were
# already validated by this pipeline. Expired entries must be fetched again.
with crossref_cache.transact():
    if "seeded" not in crossref_cache:
        for doi, citation in previous_nhml.items():
            if citation.get("highlight_authors") and citation.get("publisher") and citation.get("date"):
                verified = {key: value for key, value in citation.items() if key in citation_fields}
                crossref_cache.set(doi, {"citation": verified}, expire=cache_lifetime)
        crossref_cache.set("seeded", True)


def cached_citation(doi):
    entry = crossref_cache.get(doi)
    if entry is not None:
        log(f"Crossref cache hit: {doi}", indent=1)
        if "excluded" in entry:
            raise ExcludedPublication(entry["excluded"])
        return entry["citation"]

    try:
        citation = fetch_citation(doi)
    except ExcludedPublication as error:
        # A refusal for a previously verified DOI must fail the run and be
        # rechecked next time, rather than becoming a cached deletion.
        if doi not in previous_nhml:
            crossref_cache.set(doi, {"excluded": str(error)}, expire=exclusion_lifetime)
        raise
    crossref_cache.set(doi, {"citation": citation}, expire=cache_lifetime)
    return citation


log()

log("Compiling sources")

# compiled list of sources
sources = []

# in-order list of plugins to run
plugins = ["google-scholar", "pubmed", "orcid", "sources"]

# loop through plugins
for plugin in plugins:
    # convert into path object
    plugin = Path(f"plugins/{plugin}.py")

    log(f"Running {plugin.stem} plugin")

    # get all data files to process with current plugin
    files = Path.cwd().glob(f"_data/{plugin.stem}*.*")
    files = list(filter(lambda p: p.suffix in [".yaml", ".yml", ".json"], files))

    log(f"Found {len(files)} {plugin.stem}* data file(s)", indent=1)

    # loop through data files
    for file in files:
        log(f"Processing data file {file.name}", indent=1)

        # load data from file
        try:
            data = load_data(file)
            # check if file in correct format
            if not list_of_dicts(data):
                raise Exception(f"{file.name} data file not a list of dicts")
        except Exception as e:
            log(e, indent=2, level="ERROR")
            errors.append(e)
            continue

        # loop through data entries
        for index, entry in enumerate(data):
            log(f"Processing entry {index + 1} of {len(data)}, {label(entry)}", level=2)

            # run plugin on data entry to expand into multiple sources
            try:
                expanded = import_module(f"plugins.{plugin.stem}").main(entry)
                # check that plugin returned correct format
                if not list_of_dicts(expanded):
                    raise Exception(f"{plugin.stem} plugin didn't return list of dicts")
            # catch any plugin error
            except Exception as e:
                # log detailed pre-formatted/colored trace
                print(traceback.format_exc())
                # log high-level error
                log(e, indent=3, level="ERROR")
                errors.append(e)
                continue

            # loop through sources
            for source in expanded:
                if plugin.stem != "sources":
                    log(label(source), level=3)

                # include meta info about source
                source["plugin"] = plugin.name
                source["file"] = file.name

                # add source to compiled list
                sources.append(source)

            if plugin.stem != "sources":
                log(f"{len(expanded)} source(s)", indent=3)


log("Merging sources by id")

# merge sources with matching (non-blank) ids
for a in range(0, len(sources)):
    a_id = get_safe(sources, f"{a}.id", "")
    if not a_id:
        continue
    for b in range(a + 1, len(sources)):
        b_id = get_safe(sources, f"{b}.id", "")
        if b_id == a_id:
            log(f"Found duplicate {b_id}", indent=2)
            sources[a].update(sources[b])
            sources[b] = {}
sources = [entry for entry in sources if entry]


log(f"{len(sources)} total source(s) to cite")


log()

log("Generating citations")

# list of new citations
citations = []
nhml_dois = set()
nhml_works = set()


# loop through compiled sources
for index, source in enumerate(sources):
    log(f"Processing source {index + 1} of {len(sources)}, {label(source)}")

    # if explicitly flagged, remove/ignore entry
    if get_safe(source, "remove", False) == True:
        continue

    # new citation data for source
    citation = {}

    # source id
    _id = get_safe(source, "id", "").strip()

    if source.get("file") == SOURCE_FILE:
        doi = None
        try:
            doi = normalize_doi(_id)
            if doi in nhml_dois:
                log(f"Duplicate DOI omitted: {doi}", level="WARNING")
                continue
            nhml_dois.add(doi)
            citation = cached_citation(doi)
        except ExcludedPublication as error:
            if doi in previous_nhml:
                errors.append(f"Previously verified publication {_id} is no longer verified: {error}")
                continue
            log(f"{_id}: {error}", level="WARNING")
            warnings.append(f"{_id}: {error}")
            continue
        except Exception as error:
            # Preserve the last complete output when the metadata service is unavailable.
            log(f"Crossref lookup failed for {_id}: {error}", level="ERROR")
            exit(1)

        work_key = (
            citation["title"].casefold(),
            tuple(author.casefold() for author in citation["authors"]),
            citation["publisher"].casefold(),
            citation["date"][:4],
        )
        if work_key in nhml_works:
            log(f"Duplicate publication omitted: {doi}", level="WARNING")
            continue
        nhml_works.add(work_key)

        # Retain optional editorial fields without overriding verified bibliographic data.
        citations.append({**source, **citation})
        continue

    # manubot doesn't work without an id
    if _id:
        log("Using Manubot to generate citation", indent=1)

        try:
            # run manubot and set citation
            citation = cite_with_manubot(_id)

        # if manubot cannot cite source
        except Exception as e:
            plugin = get_safe(source, "plugin", "")
            file = get_safe(source, "file", "")
            # if regular source (id entered by user), throw error
            if plugin == "sources.py":
                log(e, indent=3, level="ERROR")
                errors.append(f"Manubot could not generate citation for source {_id}")
            # otherwise, if from metasource (id retrieved from some third-party api), just warn
            else:
                log(e, indent=3, level="WARNING")
                warnings.append(
                    f"Manubot could not generate citation for source {_id} (from {file} with {plugin})"
                )
                # discard source from citations
                continue

    # preserve fields from input source, overriding existing fields
    citation.update(source)

    # ensure date in proper format for correct date sorting
    if get_safe(citation, "date", ""):
        citation["date"] = format_date(get_safe(citation, "date", ""))

    # add new citation to list
    citations.append(citation)


log()

# A still-requested, previously generated DOI cannot disappear as a side
# effect of validation, changes to deduplication, or partial service output.
generated_dois = {
    normalize_doi(citation["id"])
    for citation in citations
    if citation.get("nhml_publication") is True
}
for doi in sorted((previous_nhml.keys() & nhml_dois) - generated_dois):
    errors.append(f"Previously verified DOI missing from new output: {doi}")

if not errors:
    log("Saving updated citations")
    with NamedTemporaryFile(dir=output_file.parent, prefix=".citations-", delete=False) as temporary:
        update_file = Path(temporary.name)
    try:
        save_data(update_file, citations)
        update_file.replace(output_file)
    except Exception as error:
        log(error, level="ERROR")
        errors.append(error)
    finally:
        update_file.unlink(missing_ok=True)


# exit at end, so user can see all errors/warnings in one run
if len(warnings):
    log(f"{len(warnings)} warning(s) occurred above", level="WARNING")
    for warning in warnings:
        log(warning, indent=1, level="WARNING")

if len(errors):
    log(f"{len(errors)} error(s) occurred above", level="ERROR")
    for error in errors:
        log(error, indent=1, level="ERROR")
    log()
    exit(1)

else:
    log("All done!", level="SUCCESS")

log()
