#!/usr/bin/env python3
"""Vaurel translations: builds the French, Spanish and Arabic pages.

The English pages in the main folder are the originals. Each language has a
translation file, i18n/<lang>.json, that maps English text to its translation.
This tool reads the English pages and scripts, and writes:

  fr/*.html, es/*.html, ar/*.html   the translated pages (don't edit these)
  js/lang/<lang>.js                 the translated script messages
  i18n/strings.json                 every English text on the site, for reference

and adds the language links (hreflang) to the head of every page.

Usage (from the main folder, Python 3, nothing to install):

  python3 tools/i18n.py build     build everything, then list what's missing
  python3 tools/i18n.py check     only list texts that have no translation yet
  python3 tools/i18n.py missing fr  print the missing French texts as JSON,
                                    ready to translate and add to i18n/fr.json

When you change English wording, run build: the new wording shows in English
on the translated pages until its translation is added to each i18n/<lang>.json.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://vaurelwatches.github.io/vaurelwatches-site/"   # change when the domain changes
LANGS = {
    "fr": {"dir": "ltr", "name": "French"},
    "es": {"dir": "ltr", "name": "Spanish"},
    "ar": {"dir": "rtl", "name": "Arabic"},
}
SKIP_PAGES = {"404.html"}                                   # English only
LEGAL_PAGES = {"terms.html", "privacy.html", "returns.html", "warranty.html"}
LEGAL_NOTE = ('This page is a translation for your convenience. If there is any difference, '
              'the <a href="../{page}" hreflang="en">English version</a> applies.')
ARABIC_FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500'
                '&family=Tajawal:wght@300;400;500&display=swap" rel="stylesheet">')
ASSET_DIRS = ("css/", "js/", "images/", "photos/")

VOID = set("area base br col embed hr img input link meta source track wbr".split())
RAW = {"script", "style"}
INLINE = set("a abbr b bdi br cite em i q s small span strong sub sup time u wbr".split())
ATTRS = {"alt", "title", "placeholder", "aria-label", "data-shopify-text", "data-shopify-html", "label"}
META_NAMES = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}

TOKEN = re.compile(
    r'<!--.*?-->'
    r'|<!\w[^>]*>'
    r'|<(/?)([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+))?)*)\s*(/?)>'
    r'|[^<]+|<', re.S)
ATTR = re.compile(r'([^\s=/>]+)(?:\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+))?')


def norm(text):
    return re.sub(r"\s+", " ", text).strip()


def plain(fragment):
    return norm(html.unescape(re.sub(r"<[^>]+>", " ", fragment)))


def worth_translating(fragment):
    text = plain(fragment)
    if not re.search(r"[A-Za-z]", text):
        return False
    if re.fullmatch(r"[\w.+-]+@[\w-]+\.[\w.]+|@\w+|https?://\S+|VAUREL|Vaurel|[A-Z]{2,4}-[A-Z0-9-]+", text):
        return False
    return True


class Node:
    def __init__(self, tag, attrs, open_start, open_end):
        self.tag, self.attrs = tag, attrs
        self.open_start, self.start = open_start, open_end   # inner content starts at self.start
        self.end = None                                       # inner content ends here
        self.children = []                                    # Node or ("text", start, end)


def parse(src):
    root = Node("#root", {}, 0, 0)
    stack = [root]
    pos = 0
    while pos < len(src):
        m = TOKEN.match(src, pos)
        tok = m.group(0)
        if m.group(2):
            closing, tag, rawattrs, selfclose = m.group(1), m.group(2).lower(), m.group(3) or "", m.group(4)
            if closing:
                while len(stack) > 1 and stack[-1].tag != tag:
                    stack.pop().end = m.start()     # forgive a missing close tag
                if len(stack) > 1:
                    stack[-1].end = m.start()
                    stack.pop()
            else:
                attrs = {}
                for a in ATTR.finditer(rawattrs):
                    v = a.group(2)
                    if v and v[0] in "\"'":
                        v = v[1:-1]
                    attrs[a.group(1).lower()] = v
                node = Node(tag, attrs, m.start(), m.end())
                stack[-1].children.append(node)
                if tag in VOID or selfclose:
                    node.end = node.start
                elif tag in RAW:
                    close = re.compile(r"</%s\s*>" % tag, re.I).search(src, m.end())
                    node.end = close.start() if close else len(src)
                    pos = close.end() if close else len(src)
                    continue
                else:
                    stack.append(node)
        elif not tok.startswith("<") or tok == "<":
            stack[-1].children.append(("text", m.start(), m.end()))
        pos = m.end()
    for n in stack[1:]:
        n.end = len(src)
    return root


def only_inline(node):
    for c in node.children:
        if isinstance(c, tuple):
            continue
        if c.tag not in INLINE or not only_inline(c):
            return False
    return True


def skipped(node):
    cls = node.attrs.get("class", "") or ""
    return node.attrs.get("translate") == "no" or re.search(r"\blogo\b", cls) or node.tag in RAW or node.tag == "svg"


def collect(src, node, units):
    """Text units: (start, end, key). An element with only text and inline tags is one unit."""
    for c in node.children:
        if isinstance(c, tuple):
            text = src[c[1]:c[2]]
            if node.tag != "#root" and worth_translating(text):
                units.append((c[1], c[2], norm(text)))
            continue
        if skipped(c):
            continue
        inner = src[c.start:c.end]
        loose_text = any(isinstance(k, tuple) and src[k[1]:k[2]].strip() for k in c.children)
        elements = [k for k in c.children if not isinstance(k, tuple)]
        if only_inline(c) and not loose_text and len(elements) > 1:
            collect(src, c, units)      # e.g. two buttons side by side: one unit each
        elif only_inline(c) and c.children and worth_translating(inner):
            target = c
            while True:   # <li><a>Home</a></li>: translate "Home", not the link around it
                kids = [k for k in target.children if not (isinstance(k, tuple) and not src[k[1]:k[2]].strip())]
                if len(kids) == 1 and not isinstance(kids[0], tuple) and kids[0].children and not skipped(kids[0]):
                    target = kids[0]
                else:
                    break
            units.append((target.start, target.end, norm(src[target.start:target.end])))
        else:
            collect(src, c, units)


def walk(node):
    for c in node.children:
        if not isinstance(c, tuple):
            yield c
            if c.tag not in RAW:
                for d in walk(c):
                    yield d


def attr_units(src, root):
    """Attribute values to translate: (value start, value end, key)."""
    out = []
    for n in walk(root):
        tag_src = src[n.open_start:n.start]
        wanted = set(ATTRS)
        if n.tag == "meta" and (n.attrs.get("name") in META_NAMES or n.attrs.get("property") in META_NAMES):
            wanted.add("content")
        if n.tag == "input" and n.attrs.get("type") in ("submit", "button"):
            wanted.add("value")
        for a in ATTR.finditer(tag_src, len(n.tag) + 1):
            name, val = a.group(1).lower(), a.group(2)
            if name in wanted and val and val[0] in "\"'":
                start = n.open_start + a.start(2) + 1
                value = val[1:-1]
                if worth_translating(value):
                    out.append((start, start + len(value), value))
    return out


def js_strings():
    """Texts passed to T("...") in the scripts, plus the watch details in js/products.js."""
    found = {}
    lit = r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\''
    call = re.compile(r'(?<![\w.$])T\(\s*(' + lit + r')\s*[,)]')
    for f in sorted(os.listdir(os.path.join(ROOT, "js"))):
        if not f.endswith(".js"):
            continue
        src = open(os.path.join(ROOT, "js", f), encoding="utf-8").read()
        for m in call.finditer(src):
            found.setdefault(decode(m.group(1)), set()).add("js/" + f)
    # Watch data: details, specs, type and description
    src = open(os.path.join(ROOT, "js", "products.js"), encoding="utf-8").read()
    pair = re.compile(r'(\w+|"[^"]+")\s*:\s*(' + lit + ')')
    blocks = re.findall(r"details:\s*\{[^}]*\}", src) + re.findall(r"\b(?:men|women):\s*\{[^}]*\}", src)
    for b in blocks:
        for k, v in pair.findall(b):
            found.setdefault(k.strip('"'), set()).add("js/products.js")
            found.setdefault(decode(v), set()).add("js/products.js")
    for k, v in re.findall(r"\b(type|description):\s*(" + lit + ")", src):
        found.setdefault(decode(v), set()).add("js/products.js")
    return {k: v for k, v in found.items() if re.search(r"[A-Za-z]", k)}


def decode(literal):
    body = literal[1:-1]
    if literal[0] == "'":
        body = body.replace('\\\'', "'").replace('"', '\\"')
    body = body.replace("\\'", "'")
    return json.loads('"' + body + '"')


def pages():
    return sorted(f for f in os.listdir(ROOT) if f.endswith(".html") and f not in SKIP_PAGES)


def read(path):
    return open(path, encoding="utf-8").read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    old = read(path) if os.path.exists(path) else None
    if old != text:
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text)


def catalogue(lang):
    path = os.path.join(ROOT, "i18n", lang + ".json")
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}


def placeholders(text):
    return sorted(re.findall(r"\{\w+\}", text))


def tags(text):
    return sorted(re.findall(r"<(/?\w+)", text))


def page_units(src):
    root = parse(src)
    units = []
    collect(src, root, units)
    return root, units, attr_units(src, root)


def hreflang_block(page):
    lines = ['<link rel="alternate" hreflang="en" href="%s%s">' % (SITE, page)]
    for code in LANGS:
        lines.append('<link rel="alternate" hreflang="%s" href="%s%s/%s">' % (code, SITE, code, page))
    lines.append('<link rel="alternate" hreflang="x-default" href="%s%s">' % (SITE, page))
    return "  <!-- languages (tools/i18n.py) -->\n  " + "\n  ".join(lines) + "\n  <!-- /languages -->\n"


def with_hreflang(src, page):
    src = re.sub(r"  <!-- languages \(tools/i18n.py\) -->.*?<!-- /languages -->\n", "", src, flags=re.S)
    return src.replace("</head>", hreflang_block(page) + "</head>", 1)


def strings_report():
    texts = {}
    for page in pages():
        src = read(os.path.join(ROOT, page))
        _, units, attrs = page_units(src)
        for _, _, key in units + attrs:
            texts.setdefault(key, set()).add(page)
    for key, where in js_strings().items():
        texts.setdefault(key, set()).update(where)
    return texts


def translate_page(src, page, lang, cat, missing):
    root, units, attrs = page_units(src)
    edits = []
    for start, end, key in units:
        t = cat.get(key)
        if t is None:
            missing.add(key)
            continue
        raw = src[start:end]
        lead = raw[:len(raw) - len(raw.lstrip())]
        trail = raw[len(raw.rstrip()):]
        edits.append((start, end, lead + t + trail))
    for start, end, key in attrs:
        t = cat.get(key)
        if t is None:
            missing.add(key)
            continue
        edits.append((start, end, t.replace('"', "&quot;")))
    edits.sort(key=lambda e: e[0], reverse=True)
    out = src
    last = len(out) + 1
    for start, end, text in edits:
        if end > last:          # overlapping edit (shouldn't happen): keep the first
            continue
        out = out[:start] + text + out[end:]
        last = start

    info = LANGS[lang]
    out = re.sub(r'<html lang="en"[^>]*>', '<html lang="%s" dir="%s">' % (lang, info["dir"]), out, count=1)
    # Paths to shared files go up one folder
    def fix(m):
        return m.group(1) + "../" + m.group(2)
    out = re.sub(r'((?:href|src)=")((?:%s)[^"]*)' % "|".join(re.escape(d) for d in ASSET_DIRS), fix, out)
    out = re.sub(r'(srcset="|,\s*)((?:images|photos)/)', lambda m: m.group(1) + "../" + m.group(2), out)
    version = re.search(r'js/i18n\.js\?v=(\d+)', out)
    v = "?v=" + version.group(1) if version else ""
    out = out.replace('<script src="../js/i18n.js',
                      '<script src="../js/lang/%s.js%s"></script>\n  <script src="../js/i18n.js' % (lang, v), 1)
    if lang == "ar":
        out = out.replace('<link rel="stylesheet" href="../css/style.css', ARABIC_FONTS + '\n  <link rel="stylesheet" href="../css/style.css', 1)
    if page in LEGAL_PAGES:
        note = cat.get(LEGAL_NOTE)
        if note is None:
            missing.add(LEGAL_NOTE)
            note = LEGAL_NOTE
        note = note.replace("{page}", page)
        out = re.sub(r'(<section class="page-hero">.*?)(\n\s*</div>\s*\n\s*</section>)',
                     lambda m: m.group(1) + '\n        <p class="translation-note">' + note + "</p>" + m.group(2),
                     out, count=1, flags=re.S)
    banner = ("<!-- Built by tools/i18n.py from ../%s and i18n/%s.json. Don't edit this file: "
              "edit the English page or the translation, then run  python3 tools/i18n.py build  -->\n") % (page, lang)
    out = out.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner, 1)
    return out


# Pages left out of the sitemap: private or not useful in search results
SITEMAP_SKIP = {"checkout.html", "wishlist.html"}


def product_ids():
    src = read(os.path.join(ROOT, "js", "products.js"))
    return re.findall(r'\bid:\s*"([a-z0-9-]+)"', src)


def sitemap():
    """sitemap.xml: every page in every language, with its translations (hreflang) for Google."""
    urls = []
    for page in pages():
        if page in SITEMAP_SKIP:
            continue
        if page == "product.html":
            urls += ["product.html?id=" + pid for pid in product_ids()]
        else:
            urls.append("" if page == "index.html" else page)
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<!-- Built by tools/i18n.py. Don\'t edit: run  python3 tools/i18n.py build  -->',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for u in urls:
        loc = lambda code: html.escape(SITE + ("" if code == "en" else code + "/") + u)
        alts = "".join('\n    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (c, loc(c)) for c in ["en"] + list(LANGS))
        alts += '\n    <xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % loc("en")
        for code in ["en"] + list(LANGS):
            out.append("  <url>\n    <loc>%s</loc>%s\n  </url>" % (loc(code), alts))
    out.append("</urlset>")
    write(os.path.join(ROOT, "sitemap.xml"), "\n".join(out) + "\n")
    write(os.path.join(ROOT, "robots.txt"),
          "# Built by tools/i18n.py\nUser-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n" % SITE)
    return len(urls) * (1 + len(LANGS))


def build(only_check=False):
    texts = strings_report()
    js = js_strings()
    problems = []
    summary = []
    for lang in LANGS:
        cat = catalogue(lang)
        for key, value in cat.items():
            if placeholders(key) != placeholders(value):
                problems.append("%s: placeholders differ in %r" % (lang, key[:70]))
            if tags(key) != tags(value):
                problems.append("%s: HTML tags differ in %r" % (lang, key[:70]))
        missing = set(k for k in texts if k not in cat)
        if LEGAL_NOTE not in cat:
            missing.add(LEGAL_NOTE)
        if not only_check:
            for page in pages():
                src = read(os.path.join(ROOT, page))
                write(os.path.join(ROOT, lang, page), with_hreflang(translate_page(src, page, lang, cat, set()), page))
            strings = {k: cat[k] for k in sorted(js) if k in cat}
            data = {"lang": lang, "dir": LANGS[lang]["dir"], "base": "../", "strings": strings}
            write(os.path.join(ROOT, "js", "lang", lang + ".js"),
                  "/* Built by tools/i18n.py from i18n/%s.json. Don't edit: edit the translation file, then run the tool. */\n"
                  "window.VAUREL_I18N = %s;\n" % (lang, json.dumps(data, ensure_ascii=False, indent=1)))
        unused = [k for k in cat if k not in texts and k != LEGAL_NOTE]
        summary.append("%s (%s): %d of %d texts translated, %d missing, %d no longer used"
                       % (lang, LANGS[lang]["name"], len(texts) + 1 - len(missing), len(texts) + 1, len(missing), len(unused)))
    if not only_check:
        for page in pages():
            path = os.path.join(ROOT, page)
            write(path, with_hreflang(read(path), page))
        report = [{"text": k, "where": sorted(v)} for k, v in sorted(texts.items())]
        report.append({"text": LEGAL_NOTE, "where": sorted(LEGAL_PAGES)})
        write(os.path.join(ROOT, "i18n", "strings.json"), json.dumps(report, ensure_ascii=False, indent=1) + "\n")
        summary.append("sitemap.xml: %d addresses" % sitemap())
    print("\n".join(summary))
    for p in problems:
        print("CHECK", p)
    return 1 if problems else 0


def missing(lang):
    texts = strings_report()
    cat = catalogue(lang)
    keys = [k for k in sorted(texts) if k not in cat]
    if LEGAL_NOTE not in cat:
        keys.append(LEGAL_NOTE)
    print(json.dumps({k: "" for k in keys}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "build"
    if cmd == "build":
        sys.exit(build())
    if cmd == "check":
        sys.exit(build(only_check=True))
    if cmd == "missing" and len(sys.argv) > 2:
        missing(sys.argv[2])
        sys.exit(0)
    print(__doc__)
    sys.exit(2)
