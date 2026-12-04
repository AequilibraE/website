# AequilibraE website

The documentation site for AequilibraE, built with [Quarto](https://quarto.org).

- Preview with live reload: `quarto preview`
- Render the site to `_site/`: `quarto render`

## Build

Section content lives in the product repos and is pulled in before rendering. Run the assembly script first, then render:

```
python scripts/assemble.py --qaequilibrae ../qaequilibrae
quarto preview
```

It needs Python with PyYAML. It replaces `qgis/` with the checkout's `docs/qgis/` and writes `_sidebar-qgis.yml` and `_channel.yml` (all gitignored). Channel options: `--site-url`, `--label` (text of the navbar version menu) and `--analytics`.
