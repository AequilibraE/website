# Match the product branches and Python version in .github/workflows/site.yml.
docs_branch := "pedro/documentation"
python_version := "3.12"

set default-list := true

sources := "_sources"
aeq_sibling := justfile_directory() / "../aequilibrae"
qaeq_sibling := justfile_directory() / "../qaequilibrae"
aequilibrae := if path_exists(aeq_sibling / ".git") == "true" { aeq_sibling } else { sources / "aequilibrae" }
qaequilibrae := if path_exists(qaeq_sibling / ".git") == "true" { qaeq_sibling } else { sources / "qaequilibrae" }
venv := justfile_directory() / sources / ".venv"

export QUARTO_PYTHON := venv / "bin/python"
# Prefer the build environment's python3 kernel to any user-installed kernel.
export JUPYTER_PATH := (venv / "share/jupyter") + if env_var_or_default("JUPYTER_PATH", "") == "" { "" } else { ":" + env_var("JUPYTER_PATH") }

# Build the combined website in _site/.
build: docs assemble
    quarto render

# Use sibling checkouts when present; clone the missing repos on the CI branch.
clone: (_clone "aequilibrae" aequilibrae) (_clone "qaequilibrae" qaequilibrae)

_clone repo checkout:
    #!/bin/sh
    set -eu
    checkout="{{ checkout }}"
    if [ "$checkout" != "{{ sources }}/{{ repo }}" ]; then
        exit 0
    fi
    if [ ! -e "$checkout" ]; then
        mkdir -p "{{ sources }}"
        git clone --branch "{{ docs_branch }}" --single-branch "https://github.com/AequilibraE/{{ repo }}.git" "$checkout"
    elif [ ! -e "$checkout/.git" ] || [ "$(git -C "$checkout" branch --show-current)" != "{{ docs_branch }}" ]; then
        printf 'Expected %s to be a checkout on %s. Move it aside or switch branches before retrying.\n' "$checkout" "{{ docs_branch }}" >&2
        exit 1
    fi

_venv:
    test -x "{{ QUARTO_PYTHON }}" || uv venv --python {{ python_version }} "{{ venv }}"

# Generate the AequilibraE data model, examples, and API reference.
generate: clone _venv
    #!/bin/sh
    set -eu
    cd "{{ aequilibrae }}"
    uv pip install --python "{{ QUARTO_PYTHON }}" '.[create]' --group docs pyyaml
    "{{ QUARTO_PYTHON }}" docs/scripts/data_model.py

    if [ "$(uname -s)" = Darwin ]; then
        if [ -z "${AEQ_SPATIALITE_DIR:-}" ] && command -v brew >/dev/null 2>&1; then
            export AEQ_SPATIALITE_DIR="$(brew --prefix libspatialite)/lib"
        fi
        if [ -n "${AEQ_SPATIALITE_DIR:-}" ]; then
            # The Windows example overwrites AEQ_SPATIALITE_DIR with a sample path.
            export DYLD_FALLBACK_LIBRARY_PATH="$AEQ_SPATIALITE_DIR${DYLD_FALLBACK_LIBRARY_PATH:+:$DYLD_FALLBACK_LIBRARY_PATH}"
        fi
    fi
    "{{ QUARTO_PYTHON }}" docs/scripts/examples.py
    cd docs
    "{{ venv }}/bin/quartodoc" build

# Render each product's standalone documentation site.
docs: generate
    #!/bin/sh
    set -eu
    cd "{{ aequilibrae }}"
    if [ -f docs/scripts/stage_concepts.py ]; then
        "{{ QUARTO_PYTHON }}" docs/scripts/stage_concepts.py
        quarto render docs/_preview
    else
        quarto render docs
    fi
    cd "{{ qaequilibrae }}/docs" && quarto render

# Refresh the combined site's docs without regenerating examples or rendering.
assemble: clone _venv
    "{{ QUARTO_PYTHON }}" -c 'import yaml' 2>/dev/null || uv pip install --python "{{ QUARTO_PYTHON }}" pyyaml
    "{{ QUARTO_PYTHON }}" scripts/assemble.py --aequilibrae "{{ aequilibrae }}" --qaequilibrae "{{ qaequilibrae }}"
