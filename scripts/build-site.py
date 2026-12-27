#!/usr/bin/env python3
"""Build the static OzvyxScript documentation website from repository Markdown.

Build-time only dependency: mistune (see requirements-site.txt).
The Markdown source files are retained next to the generated HTML pages so the
website can offer both a polished reader and the original downloadable source.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, unquote
import xml.etree.ElementTree as ET

try:
    import mistune
    from mistune.plugins import footnotes, formatting, table, task_lists, url as url_plugin
except ImportError as exc:  # pragma: no cover - instructional error path
    print("Missing site builder dependency. Run: python -m pip install -r requirements-site.txt", file=sys.stderr)
    raise SystemExit(2) from exc

ROOT = Path(__file__).resolve().parents[1]
PACKAGE_VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
SITE = ROOT / "site"
ASSETS = SITE / "assets"

PLUGIN_SET = [
    table.table,
    task_lists.task_lists,
    url_plugin.url,
    footnotes.footnotes,
    formatting.strikethrough,
]
MARKDOWN = mistune.create_markdown(escape=True, plugins=PLUGIN_SET)

ROOT_DOCS = [
    "README.md",
    "CHANGELOG.md",
    "BREAKING-CHANGES.md",
    "RELEASE-MANIFEST.md",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "GOVERNANCE.md",
    "SUPPORT.md",
]


def slugify(value: str) -> str:
    value = html.unescape(re.sub(r"<[^>]*>", "", value)).strip().lower()
    value = re.sub(r"`([^`]*)`", r"\1", value)
    value = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", value)
    value = re.sub(r"[^\w\- ]", "", value, flags=re.UNICODE)
    value = value.replace(" ", "-").strip("-")
    return value or "section"


def add_heading_ids(fragment: str) -> str:
    counts: dict[str, int] = {}

    def replace(match: re.Match[str]) -> str:
        level, inner = match.group(1), match.group(2)
        base = slugify(inner)
        counts[base] = counts.get(base, 0) + 1
        suffix = "" if counts[base] == 1 else f"-{counts[base]}"
        return f'<h{level} id="{base}{suffix}">{inner}</h{level}>'

    return re.sub(r"<h([1-6])>(.*?)</h\1>", replace, fragment, flags=re.S)


class LocalLinkRewriter(HTMLParser):
    """Rewrite repository-local Markdown links to their rendered HTML peers."""

    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self, source_path: Path, fragment: str, available_sources: set[Path]):
        super().__init__(convert_charrefs=False)
        self.source_path = source_path
        self.available_sources = available_sources
        self.parts: list[str] = []
        self.feed(fragment)
        self.close()

    def _attrs(self, attrs: list[tuple[str, str | None]]) -> str:
        encoded = []
        for key, value in attrs:
            if value is None:
                encoded.append(key)
                continue
            if key.lower() == "href":
                value = self._rewrite(value)
            encoded.append(f'{key}="{html.escape(value, quote=True)}"')
        return (" " + " ".join(encoded)) if encoded else ""

    def _rewrite(self, href: str) -> str:
        parts = urlsplit(href)
        if parts.scheme or parts.netloc or not parts.path.lower().endswith(".md"):
            return href
        try:
            target = (self.source_path.parent / unquote(parts.path)).resolve()
            target.relative_to(ROOT)
        except (ValueError, OSError):
            return href
        if not target.is_file():
            return href
        if target not in self.available_sources:
            return href
        return urlunsplit((parts.scheme, parts.netloc, parts.path[:-3] + ".html", parts.query, parts.fragment))

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.parts.append(f"<{tag}{self._attrs(attrs)}>")

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.parts.append(f"<{tag}{self._attrs(attrs)} />")

    def handle_endtag(self, tag: str) -> None:
        self.parts.append(f"</{tag}>")

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

    def handle_entityref(self, name: str) -> None:
        self.parts.append(f"&{name};")

    def handle_charref(self, name: str) -> None:
        self.parts.append(f"&#{name};")

    @property
    def result(self) -> str:
        return "".join(self.parts)


class PlainText(HTMLParser):
    def __init__(self, value: str):
        super().__init__()
        self.parts: list[str] = []
        self.feed(value)
        self.close()

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

    @property
    def text(self) -> str:
        return re.sub(r"\s+", " ", " ".join(self.parts)).strip()


def classify(path: Path) -> tuple[str, str, str]:
    rel = path.relative_to(ROOT).as_posix()
    if rel.startswith("Russian-Docs/"):
        return "ru", "guides", path.stem
    if rel.startswith("English-Docs/"):
        return "en", "guides", path.stem
    if rel.startswith("spec/"):
        lang = "en" if path.stem.endswith("-EN") else "ru"
        key = re.sub(r"-(?:RU|EN)$", "", path.stem)
        return lang, "specification", key
    if rel.startswith("architecture/"):
        lang = "en" if path.stem.endswith("-EN") or path.name == "SOURCE-EVIDENCE-INDEX.md" else "ru"
        key = re.sub(r"-EN$", "", path.stem)
        return lang, "architecture", key
    return "both", "project", path.stem


def friendly_title(path: Path, source: str) -> str:
    match = re.search(r"^#\s+(.+?)\s*$", source, re.M)
    if match:
        return match.group(1).strip().strip("`")
    return path.stem.replace("-", " ").replace("_", " ").title()


def page_order(path: Path) -> tuple[int, str]:
    match = re.match(r"^(\d+)-", path.stem)
    return (int(match.group(1)) if match else 999, path.name.lower())


def collect_sources() -> list[Path]:
    sources: list[Path] = []
    for folder in ("Russian-Docs", "English-Docs", "spec", "architecture"):
        sources.extend(sorted((ROOT / folder).rglob("*.md")))
    sources.extend(ROOT / name for name in ROOT_DOCS if (ROOT / name).is_file())
    return sorted(set(sources), key=lambda p: (p.relative_to(ROOT).parts[0].lower(), page_order(p), p.as_posix().lower()))


def language_label(lang: str) -> str:
    return {"ru": "Русский", "en": "English", "both": "RU / EN"}.get(lang, lang)


def group_label(group: str, lang: str) -> str:
    labels = {
        "guides": {"ru": "Руководство", "en": "Guides"},
        "specification": {"ru": "Спецификация языка", "en": "Language specification"},
        "architecture": {"ru": "Архитектура и разработка", "en": "Architecture & engineering"},
        "project": {"ru": "О проекте", "en": "Project"},
    }
    return labels[group]["ru" if lang == "ru" else "en"]


def make_pairs(records: list[dict]) -> None:
    lookup: dict[tuple[str, str], dict] = {}
    for item in records:
        if item["lang"] in ("ru", "en"):
            lookup[(item["pair_key"], item["lang"])] = item
    for item in records:
        if item["lang"] in ("ru", "en"):
            other = lookup.get((item["pair_key"], "en" if item["lang"] == "ru" else "ru"))
            if other:
                item["pair_href"] = other["href"]
                item["pair_title"] = other["title"]


def make_sidebar(records: list[dict], lang: str, current_id: str, root_prefix: str) -> str:
    visible = [item for item in records if item["lang"] in (lang, "both")]
    groups = ["guides", "specification", "architecture", "project"]
    chunks = ['<nav class="side-nav" aria-label="Documentation navigation">']
    for group in groups:
        items = [item for item in visible if item["group"] == group]
        if not items:
            continue
        chunks.append(f'<div class="nav-group"><div class="nav-group-title">{html.escape(group_label(group, lang))}</div>')
        chunks.append('<div class="nav-items">')
        for item in items:
            active = " is-active" if item["id"] == current_id else ""
            chunks.append(
                f'<a class="nav-link{active}" href="{root_prefix}{html.escape(item["href"], quote=True)}"'
                f' data-page-link="{html.escape(item["id"], quote=True)}">'
                f'<span class="nav-link-text">{html.escape(item["title"])}</span>'
                f'<span class="nav-link-arrow" aria-hidden="true">↗</span></a>'
            )
        chunks.append("</div></div>")
    chunks.append("</nav>")
    return "".join(chunks)


def make_page(record: dict, records: list[dict], markdown_html: str, root_prefix: str) -> str:
    lang = record["lang"] if record["lang"] in ("ru", "en") else "ru"
    is_ru = lang == "ru"
    labels = {
        "home": "На главную" if is_ru else "Home",
        "search": "Поиск по документации…" if is_ru else "Search documentation…",
        "download": "Скачать Markdown" if is_ru else "Download Markdown",
        "source": "Исходный файл сохранён отдельно" if is_ru else "Original Markdown is preserved",
        "toc": "На этой странице" if is_ru else "On this page",
        "empty_toc": "Заголовки появятся здесь" if is_ru else "Page headings will appear here",
        "prev": "Предыдущий раздел" if is_ru else "Previous section",
        "next": "Следующий раздел" if is_ru else "Next section",
        "read": "мин. чтения" if is_ru else "min read",
        "print": "Печать" if is_ru else "Print",
        "theme": "Переключить тему" if is_ru else "Toggle theme",
        "menu": "Открыть меню" if is_ru else "Open menu",
        "close": "Закрыть меню" if is_ru else "Close menu",
        "spec_label": group_label(record["group"], lang),
    }
    title = record["title"]
    description = record["excerpt"][:220]
    sidebar = make_sidebar(records, lang, record["id"], root_prefix)
    pair_href = record.get("pair_href")
    pair_title = "English" if is_ru else "Русский"
    switch = f'<a class="top-link language-switch" href="{root_prefix}{html.escape(pair_href, quote=True)}">{pair_title}</a>' if pair_href else f'<a class="top-link language-switch" href="{root_prefix}index.html">{pair_title}</a>'
    current_index = next((i for i, x in enumerate([r for r in records if r["group"] == record["group"] and r["lang"] in (lang, "both")]) if x["id"] == record["id"]), 0)
    group_records = [r for r in records if r["group"] == record["group"] and r["lang"] in (lang, "both")]
    prev_record = group_records[current_index - 1] if current_index > 0 else None
    next_record = group_records[current_index + 1] if current_index + 1 < len(group_records) else None
    prev_html = f'<a class="pager-card" href="{root_prefix}{html.escape(prev_record["href"], quote=True)}"><span>{labels["prev"]}</span><strong>← {html.escape(prev_record["title"])}</strong></a>' if prev_record else '<span></span>'
    next_html = f'<a class="pager-card next" href="{root_prefix}{html.escape(next_record["href"], quote=True)}"><span>{labels["next"]}</span><strong>{html.escape(next_record["title"])} →</strong></a>' if next_record else '<span></span>'
    word_count = len(record["search_text"].split())
    read_minutes = max(1, round(word_count / 190))
    download_href = root_prefix + record["source"]
    doc_group = html.escape(labels["spec_label"])
    return f'''<!doctype html>
<html lang="{lang}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#090f1d">
  <meta name="description" content="{html.escape(description, quote=True)}">
  <meta property="og:title" content="{html.escape(title, quote=True)} — OzvyxScript">
  <meta property="og:description" content="{html.escape(description, quote=True)}">
  <meta property="og:type" content="article">
  <title>{html.escape(title)} — OzvyxScript Docs</title>
  <link rel="icon" href="{root_prefix}site/assets/brand.svg" type="image/svg+xml">
  <link rel="stylesheet" href="{root_prefix}site/assets/styles.css">
</head>
<body data-site-root="{root_prefix}" data-page-id="{html.escape(record['id'], quote=True)}" data-lang="{lang}">
  <div class="reading-progress" aria-hidden="true"><span id="reading-progress-bar"></span></div>
  <header class="topbar">
    <a class="brand" href="{root_prefix}index.html" aria-label="OzvyxScript home">
      <span class="brand-mark">O<span>.</span></span><span class="brand-word">Ozvyx<span>Script</span></span>
    </a>
    <div class="topbar-center"><span class="topbar-context">{doc_group}</span><span class="release-pill">v{PACKAGE_VERSION} <i></i> Current release</span></div>
    <div class="topbar-actions">
      <label class="global-search"><span class="search-icon">⌕</span><input type="search" id="doc-search" placeholder="{html.escape(labels['search'], quote=True)}" autocomplete="off"><kbd>Ctrl K</kbd></label>
      <div id="search-results" class="search-results" hidden></div>
      {switch}
      <button class="icon-button" id="theme-toggle" type="button" aria-label="{html.escape(labels['theme'], quote=True)}" title="{html.escape(labels['theme'], quote=True)}">◐</button>
      <button class="icon-button mobile-menu-button" id="mobile-menu-toggle" type="button" aria-label="{html.escape(labels['menu'], quote=True)}" aria-expanded="false">☰</button>
    </div>
  </header>
  <div class="mobile-scrim" id="mobile-scrim"></div>
  <div class="docs-layout">
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-heading"><span>{'НАВИГАЦИЯ' if is_ru else 'NAVIGATION'}</span><span class="sidebar-version">01 / {PACKAGE_VERSION}</span></div>
      {sidebar}
      <div class="sidebar-bottom"><a href="{root_prefix}README.html">{'О проекте' if is_ru else 'Project overview'}</a><a href="https://github.com/mixailneAI/OzvyxScript" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div>
    </aside>
    <main class="article-main" id="main-content">
      <div class="article-toolbar">
        <a class="back-home" href="{root_prefix}index.html">← {labels['home']}</a>
        <div class="article-tools"><span class="reading-time">◷ {read_minutes} {labels['read']}</span><button class="text-button" type="button" id="print-page">{labels['print']}</button></div>
      </div>
      <div class="article-heading-meta"><span class="article-category">{doc_group}</span><span class="meta-dot">·</span><span>{language_label(lang)}</span><span class="meta-dot">·</span><span>OzvyxScript {PACKAGE_VERSION}</span></div>
      <div class="article-actions"><a class="download-button" href="{html.escape(download_href, quote=True)}" download>↓ <span>{labels['download']}</span></a><span class="source-note">{labels['source']}</span></div>
      <details class="mobile-toc" id="mobile-toc"><summary>{labels['toc']}</summary><nav id="mobile-toc-list"></nav></details>
      <article class="prose" id="article">{markdown_html}</article>
      <nav class="article-pager" aria-label="Document navigation">{prev_html}{next_html}</nav>
      <footer class="article-footer"><span>© 2026 OzvyxScript · MIT License</span><a href="https://github.com/mixailneAI/OzvyxScript" target="_blank" rel="noopener noreferrer">GitHub repository ↗</a></footer>
    </main>
    <aside class="toc-panel" aria-label="Table of contents"><div class="toc-sticky"><div class="toc-title">{labels['toc']}</div><nav id="toc-list"><span class="toc-empty">{labels['empty_toc']}</span></nav><div class="toc-bottom"><span class="toc-line"></span><span>OZVYXSCRIPT / {PACKAGE_VERSION}</span></div></div></aside>
  </div>
  <script defer src="{root_prefix}site/assets/app.js"></script>
</body>
</html>'''


def render_page(source_path: Path, record: dict, records: list[dict], available_sources: set[Path]) -> str:
    source = source_path.read_text(encoding="utf-8")
    rendered = MARKDOWN(source)
    rendered = add_heading_ids(rendered)
    rendered = LocalLinkRewriter(source_path, rendered, available_sources).result
    output_path = source_path.with_suffix(".html")
    root_prefix = Path(__import__("os").path.relpath(ROOT, output_path.parent)).as_posix()
    root_prefix = "./" if root_prefix == "." else root_prefix.rstrip("/") + "/"
    return make_page(record, records, rendered, root_prefix)


def make_records(sources: list[Path]) -> list[dict]:
    records: list[dict] = []
    for path in sources:
        source = path.read_text(encoding="utf-8")
        lang, group, pair_key = classify(path)
        title = friendly_title(path, source)
        rel = path.relative_to(ROOT).as_posix()
        rendered = MARKDOWN(source)
        plain = PlainText(rendered).text
        excerpt = plain[:320]
        page_id = path.relative_to(ROOT).with_suffix("").as_posix().lower()
        records.append({
            "id": page_id,
            "title": title,
            "lang": lang,
            "group": group,
            "pair_key": pair_key,
            "href": rel[:-3] + ".html",
            "source": rel,
            "excerpt": excerpt,
            "search_text": plain,
        })
    make_pairs(records)
    return records


def load_public_sitemap() -> str:
    """Use the sitemap for the actual GitHub Pages site under website/."""
    sitemap_path = ROOT / "website" / "sitemap.xml"
    if not sitemap_path.is_file():
        raise RuntimeError("Missing website/sitemap.xml; the published site sitemap is required.")

    content = sitemap_path.read_text(encoding="utf-8")
    try:
        sitemap_root = ET.fromstring(content)
    except ET.ParseError as exc:
        raise RuntimeError(f"Invalid website/sitemap.xml: {exc}") from exc

    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    loc_nodes = sitemap_root.findall("sm:url/sm:loc", namespace)
    if not loc_nodes:
        raise RuntimeError("website/sitemap.xml contains no URL entries.")

    expected_prefix = "/OzvyxScript/website/"
    for node in loc_nodes:
        url = (node.text or "").strip()
        parsed = urlsplit(url)
        if parsed.netloc != "mixailneai.github.io" or not parsed.path.startswith(expected_prefix):
            raise RuntimeError(f"Unexpected URL in website/sitemap.xml: {url}")
        relative = unquote(parsed.path[len(expected_prefix):]) or "index.html"
        target = ROOT / "website" / relative
        if not target.is_file():
            raise RuntimeError(f"Sitemap URL does not exist in website/: {url}")

    return content


def build_outputs() -> dict[str, str]:
    sources = collect_sources()
    records = make_records(sources)
    available_sources = {path.resolve() for path in sources}
    outputs: dict[str, str] = {}
    for source_path, record in zip(sources, records):
        output_rel = source_path.relative_to(ROOT).with_suffix(".html").as_posix()
        outputs[output_rel] = render_page(source_path, record, records, available_sources)
    search_payload = {
        "version": 1,
        "documents": [{k: v for k, v in item.items() if k != "pair_key"} for item in records],
    }
    outputs["site/assets/search-index.json"] = json.dumps(search_payload, ensure_ascii=False, separators=(",", ":")) + "\n"
    # The repository root redirects visitors to website/index.html. Keep the
    # root sitemap in sync with the sitemap for that actual published website;
    # listing the Markdown renderer's duplicate root HTML pages creates the
    # wrong public URLs and omits the site's language/game pages.
    outputs["sitemap.xml"] = load_public_sitemap()
    return outputs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if generated site pages are out of date")
    args = parser.parse_args()
    outputs = build_outputs()
    stale: list[str] = []
    for rel, content in outputs.items():
        target = ROOT / rel
        if args.check:
            if not target.is_file() or target.read_text(encoding="utf-8") != content:
                stale.append(rel)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8", newline="\n")
    if args.check:
        if stale:
            print("Generated documentation pages are stale:")
            for item in stale:
                print(f"  - {item}")
            print("Run: python scripts/build-site.py")
            return 1
        html_count = sum(1 for name in outputs if name.endswith(".html"))
        print(f"Site build is up to date: {html_count} HTML pages + search index + sitemap")
    else:
        html_count = sum(1 for name in outputs if name.endswith(".html"))
        print(f"Generated {html_count} HTML documentation pages, search index and sitemap.")
        for item in outputs:
            if item.endswith(".html"):
                print(f"  {item}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
