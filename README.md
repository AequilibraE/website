# AequilibraE website

The documentation site for AequilibraE, built with [Quarto](https://quarto.org).

## Build locally

Install Git, [just](https://just.systems/), [uv](https://docs.astral.sh/uv/), and [Quarto](https://quarto.org/).
The AequilibraE build also needs a compiler with OpenMP support and SpatiaLite.

On macOS with Homebrew:

```sh
brew install llvm libspatialite
export CC="$(brew --prefix llvm)/bin/clang"
export CXX="$(brew --prefix llvm)/bin/clang++"
export AEQ_SPATIALITE_DIR="$(brew --prefix libspatialite)/lib"
```

On Ubuntu:

```sh
sudo apt-get install build-essential libsqlite3-mod-spatialite libspatialite-dev
```

From the website checkout, run:

```sh
just build
```

The build uses sibling checkouts at `../aequilibrae` and `../qaequilibrae` if they exist. It uses their current branches and uncommitted files without pulling or switching branches. If a checkout is absent, the build clones `pedro/documentation` into `_sources/`.

`just build` generates the AequilibraE pages, renders both standalone docs sites, and renders the combined site into `_site/`. The examples download data and need network access.

### Edit a section landing page

Edit `docs/concepts/index.qmd` or `docs/python/index.qmd` in AequilibraE. Edit `docs/qgis/index.qmd` in QAequilibraE.
To preview the AequilibraE docs, run `python docs/scripts/stage_concepts.py` and then `quarto preview docs/_preview`.
To preview the QAequilibraE docs, run `quarto preview docs`.

To see product edits on the combined site, stop any running website preview. Run `just assemble` from this checkout, then `quarto preview`. Assembly copies the pages and navigation without rerunning examples. Run `just generate` first if the AequilibraE checkout has no generated API reference.

Assembly replaces the local `concepts/`, `python/`, and `qgis/` directories, including their landing pages. It also writes `_sidebar-aequilibrae.yml`, `_sidebar-qgis.yml`, `objects.json`, and `_channel.yml`. Git ignores all these outputs.

## Publishing

`.github/workflows/site.yml` builds the site and publishes it to GitHub Pages at
<https://aequilibrae.github.io/website/>. It builds AequilibraE and QAequilibraE from the branches named in its
`AEQUILIBRAE_REF` and `QAEQUILIBRAE_REF` variables (both `pedro/documentation` for now). It runs on pushes to `main`
and `pedro/initial_website`, and builds pull requests without publishing them.

Product repos trigger a rebuild with a `repository_dispatch` event, sent with a secret `WEBSITE_DISPATCH_TOKEN` that can
dispatch to `AequilibraE/website`. GitHub runs dispatched and manual runs only from the workflow on `main`.
