"""Pull product-repo content into the website tree before `quarto render`."""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent

SECTION_NAV = {
    "concepts": {"Documentation": "project-structure.html"},
    "python": {"Getting started": "installation.html", "Documentation": "api/index.html"},
    "qgis": {"Getting started": "getting_started.html", "Documentation": "menus_in_detail/project.html"},
}


def write_yaml(path, data):
    path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")


def hide_sidebar(page):
    source = page.read_text(encoding="utf-8")
    metadata, body = {}, source
    if source.startswith("---\n"):
        header, _, body = source[4:].partition("\n---\n")
        metadata = yaml.safe_load(header) or {}
    metadata["sidebar"] = False
    page.write_text(f"---\n{yaml.safe_dump(metadata, sort_keys=False)}---\n{body}", encoding="utf-8")


def copy_section(docs, folder, repo):
    """Copy a product docs section, including its landing page."""
    shutil.rmtree(ROOT / folder, ignore_errors=True)
    stage_script = docs / "scripts" / "stage_concepts.py"
    if folder == "concepts" and stage_script.is_file():
        subprocess.run([sys.executable, str(stage_script), str(ROOT)], check=True)
    else:
        shutil.copytree(docs / folder, ROOT / folder)
    metadata = ROOT / folder / "_metadata.yml"
    data = yaml.safe_load(metadata.read_text(encoding="utf-8")) if metadata.exists() else {}
    data["ae-source"] = {"repo": repo, "branch": "develop", "root": "docs"}
    data.update({"ae-title-prefix": "AequilibraE", "title-prefix": ""})  # See tab-title.lua
    data["sidebar"] = folder
    if folder in SECTION_NAV:
        links = {"Overview": "index.html", **SECTION_NAV[folder]}
        data["ae-section-tabs"] = [{"text": text, "href": f"{folder}/{href}"} for text, href in links.items()]
    write_yaml(metadata, data)
    if entry := SECTION_NAV.get(folder, {}).get("Getting started"):
        hide_sidebar(ROOT / folder / Path(entry).with_suffix(".qmd"))


def documentation_items(items, excluded):
    """Remove links that have their own section tab from the documentation tree."""
    for item in items:
        href = item if isinstance(item, str) else item.get("href")
        if href in excluded:
            continue
        if isinstance(item, dict) and "contents" in item:
            children = list(documentation_items(item["contents"], excluded))
            if item.get("section") == "Get started" and not href:
                yield from children
            elif children or href:
                yield {**item, "contents": children}
        else:
            yield item


def copy_sidebars(docs, ids, out):
    """Copy the sidebars, docked as in the QAequilibraE docs: Quarto takes the style of the first sidebar for all."""
    sidebars = yaml.safe_load((docs / "_quarto.yml").read_text(encoding="utf-8"))["website"]["sidebar"]
    sidebars = [{**s, "style": "docked"} for s in sidebars if s.get("id") in ids]
    for sidebar in sidebars:
        folder = sidebar["id"]
        excluded = {f"{folder}/index.qmd"}
        if entry := SECTION_NAV.get(folder, {}).get("Getting started"):
            excluded.add(f"{folder}/{Path(entry).with_suffix('.qmd')}")
        sidebar["contents"] = list(documentation_items(sidebar["contents"], excluded))
    write_yaml(ROOT / out, {"website": {"sidebar": sidebars}})


def assemble_qgis(source):
    docs = Path(source) / "docs"
    copy_section(docs, "qgis", "AequilibraE/qaequilibrae")
    copy_sidebars(docs, ["qgis"], "_sidebar-qgis.yml")


def assemble_aequilibrae(source):
    """Concepts and Python sections; the data model, examples and API pages must be generated in the checkout first."""
    docs = Path(source) / "docs"
    inventory = docs / "objects.json"
    if not inventory.is_file():
        raise SystemExit(f"Missing {inventory}. Generate the AequilibraE docs first (just generate).")
    for folder in ("concepts", "python"):
        copy_section(docs, folder, "AequilibraE/aequilibrae")
    copy_sidebars(docs, ["concepts", "python"], "_sidebar-aequilibrae.yml")
    shutil.copy(inventory, ROOT / "objects.json")  # API inventory for the interlinks filter


def write_channel(site_url, label, analytics):
    website = {"site-url": site_url}
    if analytics:
        website["google-analytics"] = "G-0HRKZDXRZ7"
    write_yaml(ROOT / "_channel.yml", {"website": website, "ae-label": label})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--aequilibrae", help="root of an aequilibrae checkout")
    parser.add_argument("--qaequilibrae", help="root of a qaequilibrae checkout")
    parser.add_argument("--site-url", default="https://www.aequilibrae.com/latest/")
    parser.add_argument("--label", default="latest", help="text of the navbar version menu")
    parser.add_argument("--analytics", action="store_true", help="enable Google Analytics")
    args = parser.parse_args()
    if args.aequilibrae:
        assemble_aequilibrae(args.aequilibrae)
    if args.qaequilibrae:
        assemble_qgis(args.qaequilibrae)
    write_channel(args.site_url, args.label, args.analytics)


if __name__ == "__main__":
    main()
