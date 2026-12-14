
  ![on-push](../../actions/workflows/on-push.yaml/badge.svg)
  ![on-pull-request](../../actions/workflows/on-pull-request.yaml/badge.svg)
  ![on-schedule](../../actions/workflows/on-schedule.yaml/badge.svg)

  # SSU-NHML's Website

  Visit **[ssu-nhml.github.io](https://ssu-nhml.github.io)** 🚀

  _Built with [Lab Website Template](https://greene-lab.gitbook.io/lab-website-template-docs)_

## NHML Content Manager

See the [CMS setup and operations guide](_docs/cms.md) for GitHub sign-in, editing, and recovery.

## NHML publications

Add one entry to `_data/sources-nhml.yaml` for each DOI, for example
`- id: doi:<DOI>`. The Content Manager exposes this file as **Publications → DOI submissions**. Do not edit the generated `_data/citations.yaml` directly.

Run `python _cite/cite.py` after installing `_cite/requirements.txt`, or use
the existing citation-update workflow. The runner needs HTTPS access to
`api.crossref.org`. It verifies each DOI, publication type and year, and the
author using the deposited ORCID or full name. Entries rejected by those checks
are reported in the job log, and a Crossref connection failure preserves the
last generated file. Missing volume, issue or page details are left blank.

## News & Photos posts

Add a Markdown file to `_posts/` named `YYYY-MM-DD-slug.md`. Use the
following front matter fields when editing a post directly:

| Field | Value |
| --- | --- |
| `title` | Post title |
| `date` | Publication date |
| `news_category` | One of the labels in `_data/news_categories.yaml` |
| `image`, `image_alt` | Cover image and its accessible description |
| `summary` | Short preview for the listing |
| `photos` | Optional list of objects with `image` and `alt` |

Write the full article as the Markdown body. Jekyll generates its detail URL
under `/news/` and adds it to the listing automatically. The six demonstration
posts use `example: true`, which adds a public example label and keeps the posts
out of the Home page’s recent-news list. Delete the demonstration posts when
the real posts are ready.

### Responsive images

The Home, Research, Professor, Lab Members and News templates use a shared
responsive image include. For a new CMS image, retain the original under
`images/` for gallery zoom and generate static WebP sizes locally:

```sh
python3 _tools/optimize_images.py --widths 320,640,960,1280 images/news/new-photo.jpg
```

This uses ImageMagick and updates `_data/image_variants.json`. Commit the
manifest and generated files under `images/responsive/` alongside the original.
Use smaller widths such as `112,224,336` for member portraits. An upload without
variants still renders using its original URL; generation is optional and does
not add a deploy-time dependency. Keep meaningful alt text in the post or
profile data.
