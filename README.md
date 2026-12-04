# AequilibraE website

The documentation site for AequilibraE, built with [Quarto](https://quarto.org).

## Build

Section content lives in the product repos and is pulled in before rendering. The AequilibraE pages need their
generated parts first (data model, executed examples, API reference), built in the aequilibrae checkout with
AequilibraE importable; see its `docs/python/development/documentation.qmd`. Then assemble and render:

```
python scripts/assemble.py --aequilibrae ../aequilibrae --qaequilibrae ../qaequilibrae
quarto preview   # or quarto render, to _site/
```

It needs Python with PyYAML. It replaces `technical/`, `python/` and `qgis/` with the checkouts' `docs/technical/`,
`docs/python/` and `docs/qgis/`, replaces each section's `index.qmd` with its splash page from `_splash/`, and writes `_sidebar-aequilibrae.yml`, `_sidebar-qgis.yml`, `objects.json` (the API
inventory for interlinks) and `_channel.yml` (all gitignored). Channel options: `--site-url`, `--label` (text of the
navbar version menu) and `--analytics`.

## Publishing

`.github/workflows/site.yml` builds the site and publishes it to GitHub Pages at
<https://aequilibrae.github.io/website/>. It builds AequilibraE and QAequilibraE from the branches named in its
`AEQUILIBRAE_REF` and `QAEQUILIBRAE_REF` variables (both `pedro/documentation` for now). It runs on pushes to `main`
and `pedro/initial_website`, and builds pull requests without publishing them.

Product repos trigger a rebuild with a `repository_dispatch` event, sent with a secret `WEBSITE_DISPATCH_TOKEN` that can
dispatch to `AequilibraE/website`. GitHub runs dispatched and manual runs only from the workflow on `main`.
