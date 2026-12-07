"""Pull product-repo content into the website tree before `quarto render`."""
import argparse
import shutil
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent


def write_yaml(path, data):
    path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")


def first_href(item):
    """Return the first href in a sidebar item or nested section."""
    if isinstance(item, str):
        return item
    if item.get("href"):
        return item["href"]
    for child in item.get("contents", []):
        href = first_href(child)
        if href:
            return href
    return ""


def page_title(docs, rel_path):
    """Read the page title from YAML front matter, falling back to the file stem."""
    path = docs / rel_path
    if path.exists():
        text = path.read_text(encoding="utf-8").lstrip("\ufeff")
        if text.startswith("---"):
            parts = text.split("---", 2)
            if len(parts) >= 3:
                meta = yaml.safe_load(parts[1]) or {}
                if meta.get("title"):
                    return str(meta["title"])
    return path.stem


def section_tabs(docs, folder, sidebar):
    """Build top-level Row 1 tab entries for a section splash page."""
    tabs = []
    for item in sidebar.get("contents", []):
        raw_href = first_href(item)
        if not raw_href:
            continue
        href = raw_href.removeprefix(f"{folder}/").removesuffix(".qmd").removesuffix(".ipynb") + ".html"
        if isinstance(item, str):
            label = page_title(docs, item)
        else:
            label = item.get("section") or item.get("text") or page_title(docs, raw_href)
        tabs.append({"text": str(label), "href": href, "active": href == "index.html"})
    return tabs


def load_sidebars(docs):
    """Load sidebars from a product repo's _quarto.yml keyed by id."""
    sidebars = yaml.safe_load((docs / "_quarto.yml").read_text(encoding="utf-8"))["website"]["sidebar"]
    return {s["id"]: s for s in sidebars if s.get("id")}


def copy_section(docs, folder, repo, sidebar=None):
    """Copy a docs folder of a product repo, with the section splash page of this repo as its index."""
    shutil.rmtree(ROOT / folder, ignore_errors=True)
    shutil.copytree(docs / folder, ROOT / folder)
    shutil.copy(ROOT / "_splash" / f"{folder}.qmd", ROOT / folder / "index.qmd")
    metadata = ROOT / folder / "_metadata.yml"
    data = yaml.safe_load(metadata.read_text(encoding="utf-8")) if metadata.exists() else {}
    data["ae-source"] = {"repo": repo, "branch": "develop", "root": "docs"}
    data.update({"ae-title-prefix": "aeq", "title-prefix": ""})  # tab titles "aeq - Page title" (tab-title.lua)
    if folder in ("python", "qgis"):
        data["toc"] = False  # no "On this page" list in the right margin
    if sidebar:
        data["ae-splash-tabs"] = section_tabs(docs, folder, sidebar)
    write_yaml(metadata, data)


def copy_sidebars(docs, ids, out):
    """Copy the sidebars, docked as in the QAequilibraE docs: Quarto takes the style of the first sidebar for all."""
    sidebars = yaml.safe_load((docs / "_quarto.yml").read_text(encoding="utf-8"))["website"]["sidebar"]
    sidebars = [{**s, "style": "docked"} for s in sidebars if s.get("id") in ids]
    write_yaml(ROOT / out, {"website": {"sidebar": sidebars}})


def assemble_qgis(source):
    docs = Path(source) / "docs"
    sidebars = load_sidebars(docs)
    copy_section(docs, "qgis", "AequilibraE/qaequilibrae", sidebar=sidebars.get("qgis"))
    copy_sidebars(docs, ["qgis"], "_sidebar-qgis.yml")


def assemble_aequilibrae(source):
    """Technical and Python sections; the data model, examples and API pages must be generated in the checkout first."""
    docs = Path(source) / "docs"
    sidebars = load_sidebars(docs)
    for folder in ("technical", "python"):
        copy_section(docs, folder, "AequilibraE/aequilibrae", sidebar=sidebars.get(folder))
    copy_sidebars(docs, ["technical", "python"], "_sidebar-aequilibrae.yml")
    shutil.copy(docs / "objects.json", ROOT / "objects.json")  # API inventory for the interlinks filter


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
