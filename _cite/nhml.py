"""Validate NHML DOI inputs and turn Crossref records into site citations."""

import json
import re
from datetime import date
from html import unescape
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

SOURCE_FILE = "sources-nhml.yaml"
ORCID = "0000-0002-9026-563X"
FIRST_YEAR = 2005
NOTICE = re.compile(
    r"^\s*(?:(?:publisher|author)\s+)?(?:correction|corrigendum|erratum|"
    r"retraction|withdrawal|expression of concern|conference abstract|"
    r"meeting abstract|abstracts?\s+(?:of|from)\b)(?:\s*[:–—-]|\s+(?:to|for|of)\b|\s*$)",
    re.IGNORECASE,
)


class ExcludedPublication(ValueError):
    """The DOI or its bibliography does not meet the publication criteria."""


def normalize_doi(value):
    doi = re.sub(r"^(?:doi:\s*|https?://(?:dx\.)?doi\.org/)", "", value.strip(), flags=re.I)
    if not re.fullmatch(r"10\.\d{4,9}/[^\s?#]+", doi, flags=re.ASCII):
        raise ExcludedPublication("invalid DOI")
    return doi.lower()


def clean(value):
    return unescape(re.sub(r"<[^>]+>", "", value)).strip()


def kwark_author(author):
    orcid = author.get("ORCID", "").rstrip("/").rsplit("/", 1)[-1]
    if orcid:
        return orcid.upper() == ORCID
    given = re.sub(r"[^a-z]", "", author.get("given", "").lower())
    family = re.sub(r"[^a-z]", "", author.get("family", "").lower())
    return (given, family) in {("youngje", "kwark"), ("kwark", "youngje")}


def publication_date(record):
    for field in ("published-print", "published", "published-online", "issued"):
        parts = record.get(field, {}).get("date-parts", [[]])[0]
        if parts:
            # Validate the parts, then return only the precision Crossref supplied.
            date(*([*parts, 1, 1][:3]))
            return "-".join(f"{part:04d}" if i == 0 else f"{part:02d}" for i, part in enumerate(parts))
    raise ExcludedPublication("publication year missing")


def citation_from_record(doi, record):
    if normalize_doi(record.get("DOI", "")) != doi:
        raise ExcludedPublication("Crossref DOI does not match")
    title = clean(next(iter(record.get("title", [])), ""))
    journal = clean(next(iter(record.get("container-title", [])), ""))
    if (record.get("type") != "journal-article" or not title or NOTICE.match(title)
            or record.get("update-to") or record.get("subtype") in {"abstract", "conference-abstract"}):
        raise ExcludedPublication("not an eligible journal article")
    published = publication_date(record)
    if int(published[:4]) < FIRST_YEAR:
        raise ExcludedPublication(f"published before {FIRST_YEAR}")
    author_records = record.get("author", [])
    authors = [
        clean(" ".join(filter(None, [author.get("given"), author.get("family"), author.get("suffix")]))
              or author.get("name", ""))
        for author in author_records
    ]
    highlighted = [author for author, raw in zip(authors, author_records) if author and kwark_author(raw)]
    if not highlighted:
        raise ExcludedPublication("Young-Je Kwark not verified in Crossref author list")
    if not journal or not all(authors):
        raise ExcludedPublication("journal or full author list missing")
    citation = {
        "id": f"doi:{doi}",
        "title": title,
        "authors": authors,
        "highlight_authors": highlighted,
        "publisher": journal,
        "date": published,
        "link": f"https://doi.org/{quote(doi, safe='/')}",
        "type": "paper",
        "nhml_publication": True,
    }
    for field in ("volume", "issue", "page", "article-number"):
        if record.get(field):
            citation[field] = clean(record[field])
    return citation


def fetch_citation(doi):
    url = f"https://api.crossref.org/works/{quote(doi, safe='')}"
    request = Request(url, headers={"Accept": "application/json", "User-Agent": "SSU-NHML bibliography/1.0"})
    try:
        with urlopen(request, timeout=12) as response:
            record = json.load(response)["message"]
    except HTTPError as error:
        if error.code == 404:
            raise ExcludedPublication("DOI absent from Crossref") from error
        raise
    return citation_from_record(doi, record)
