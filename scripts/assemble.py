"""Pull product-repo content into the website tree before `quarto render`."""
import argparse
import shutil
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent


def write_yaml(path, data):
    path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")


def assemble_qgis(source):
    docs = Path(source) / "docs"
    shutil.rmtree(ROOT / "qgis", ignore_errors=True)
    shutil.copytree(docs / "qgis", ROOT / "qgis")
    sidebars = yaml.safe_load((docs / "_quarto.yml").read_text(encoding="utf-8"))["website"]["sidebar"]
    sidebar = next(s for s in sidebars if s.get("id") == "qgis")
    write_yaml(ROOT / "_sidebar-qgis.yml", {"website": {"sidebar": [sidebar]}})
    write_yaml(
        ROOT / "qgis" / "_metadata.yml",
        {"ae-source": {"repo": "AequilibraE/qaequilibrae", "branch": "develop", "root": "docs"}},
    )


def write_channel(site_url, label, analytics):
    website = {"site-url": site_url}
    if analytics:
        website["google-analytics"] = "G-0HRKZDXRZ7"
    write_yaml(ROOT / "_channel.yml", {"website": website, "ae-label": label})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--qaequilibrae", help="root of a qaequilibrae checkout")
    parser.add_argument("--site-url", default="https://www.aequilibrae.com/latest/")
    parser.add_argument("--label", default="latest", help="text of the navbar version menu")
    parser.add_argument("--analytics", action="store_true", help="enable Google Analytics")
    args = parser.parse_args()
    if args.qaequilibrae:
        assemble_qgis(args.qaequilibrae)
    write_channel(args.site_url, args.label, args.analytics)


if __name__ == "__main__":
    main()
