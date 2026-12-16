"""Place the section tabs in Quarto's header before the browser sees the page."""

import os
from html import escape
from html.parser import HTMLParser
from itertools import accumulate
from pathlib import Path
from urllib.parse import urljoin


class Navigation(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=False)
        self.lines = [0, *accumulate(len(line) + 1 for line in html.split("\n"))]
        self.header_end = None
        self.tabs_start = None
        self.tabs_end = None
        self.overview = None
        self.overview_current = False
        self.navbar_links = []
        self.in_header = False
        self.in_tabs = False
        self.feed(html)

    def source_offset(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "header" and attrs.get("id") == "quarto-header":
            self.in_header = True
        elif tag == "nav" and "data-ae-section-tabs" in attrs:
            self.tabs_start = self.source_offset()
            self.in_tabs = True
        elif tag == "a":
            if self.in_tabs and self.overview is None:
                self.overview = attrs.get("href")
                self.overview_current = attrs.get("aria-current") == "page"
            elif self.in_header and "nav-link" in attrs.get("class", "").split():
                start = self.source_offset()
                self.navbar_links.append((start, start + len(self.get_starttag_text()), attrs))

    def handle_endtag(self, tag):
        if tag == "header" and self.in_header:
            self.header_end = self.source_offset()
            self.in_header = False
        elif tag == "nav" and self.in_tabs:
            self.tabs_end = self.source_offset()
            self.in_tabs = False


def place_tabs(page):
    html = page.read_text(encoding="utf-8")
    if "data-ae-section-tabs" not in html:
        return
    nav = Navigation(html)
    if nav.header_end is None or nav.tabs_end is None or nav.tabs_start < nav.header_end:
        return
    tabs_end = html.index(">", nav.tabs_end) + 1
    tabs = html[nav.tabs_start:tabs_end]
    edits = [(nav.tabs_start, tabs_end, ""), (nav.header_end, nav.header_end, tabs + "\n")]

    if nav.overview:
        base = page.resolve().as_uri()
        overview = urljoin(base, nav.overview)
        for start, end, attrs in nav.navbar_links:
            if urljoin(base, attrs.get("href", "")) != overview:
                continue
            classes = attrs["class"].split()
            if "active" not in classes:
                attrs["class"] = " ".join([*classes, "active"])
            attrs["aria-current"] = "page" if nav.overview_current else "true"
            link = "<a" + "".join(
                f' {key}="{escape(value, quote=True)}"' if value is not None else f" {key}"
                for key, value in attrs.items()
            ) + ">"
            edits.append((start, end, link))
            break

    for start, end, replacement in sorted(edits, reverse=True):
        html = html[:start] + replacement + html[end:]
    page.write_text(html, encoding="utf-8")


def main():
    output_list = os.environ.get("QUARTO_USE_FILE_FOR_PROJECT_OUTPUT_FILES")
    outputs = Path(output_list).read_text(encoding="utf-8") if output_list else os.environ.get("QUARTO_PROJECT_OUTPUT_FILES", "")
    for output in outputs.splitlines():
        page = Path(output)
        if page.suffix == ".html" and page.is_file():
            place_tabs(page)


if __name__ == "__main__":
    main()
