#!/usr/bin/env python3
"""
Build the static shop pages for the Cool Beauty Supply site.

Reads  data/catalog.json  (departments, brands, products)
Writes
  shop/index.html                 all departments
  shop/<dept>/index.html          one page per department
  product/<slug>/index.html       one page per product
  brands/index.html               A–Z brand directory
  brands/<slug>/index.html        one page per brand
  assets/data.js                  compact data for the home page search

Run from the repo root:   python3 tools/build.py
"""
import html
import json
import os
import shutil
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = date.today().strftime("%Y%m%d") + "b"  # cache-busting version for assets
PHONE = "(812) 234-9092"
TEL = "tel:+18122349092"
ADDRESS = "2253 Wabash Ave, Terre Haute, IN 47807"
DIRECTIONS = "https://www.google.com/maps/dir/?api=1&destination=2253+Wabash+Ave+Terre+Haute+IN+47807"

e = lambda s: html.escape(str(s), quote=True)


def media(mid, w, h, mode="fit"):
    return f"https://static.wixstatic.com/media/{mid}/v1/{mode}/w_{w},h_{h},q_85/file.webp"


# ---------------------------------------------------------------- layout ----
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' "
        "rx='16' fill='%23df3131'/%3E%3Ctext x='50%25' y='54%25' text-anchor='middle' dominant-baseline='middle' "
        "font-family='Arial Black,Arial' font-weight='900' font-size='34' fill='white'%3EC%3C/text%3E%3C/svg%3E")


def page(title, description, body, current="", extra_head=""):
    def nav(href, label, key):
        cur = ' aria-current="page"' if key == current else ""
        return f'<a href="{href}"{cur}>{label}</a>'
    return f"""<!doctype html>
<html lang="en" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#df3131">
  <link rel="icon" href="{ICON}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://static.wixstatic.com">
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=DM+Sans:opsz,wght@9..40,400..700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/styles.css?v={V}">{extra_head}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <div class="promo" role="region" aria-label="Store announcements">
    <div class="promo__track" data-marquee>
      <span>🎓 Rose-Hulman, Ivy Tech, ISU & SMWC students: 10% off in store with valid ID</span>
      <span>🚚 Free delivery on $25+ in Terre Haute · 11 AM–6 PM, Mon–Sat</span>
      <span>✨ If it's not online, it's in the store</span>
    </div>
  </div>
  <header class="nav" data-nav>
    <div class="nav__inner wrap">
      <a class="logo" href="/" aria-label="Cool Beauty Supply home">
        <span class="logo__mark" aria-hidden="true">C</span>
        <span class="logo__text">Cool Beauty <em>Supply</em></span>
      </a>
      <nav class="nav__links" id="nav-links" aria-label="Main">
        {nav("/shop/", "Shop", "shop")}
        {nav("/#browse", "Products", "products")}
        {nav("/brands/", "Brands", "brands")}
        {nav("/contact/#visit", "Visit", "visit")}
        {nav("/contact/", "Contact", "contact")}
      </nav>
      <div class="nav__actions">
        <span class="status" data-status><span class="status__dot"></span><span data-status-text>Checking hours…</span></span>
        <a class="btn btn--small btn--ink" href="{TEL}">Call</a>
        <button class="nav__toggle" aria-expanded="false" aria-controls="nav-links" data-nav-toggle>
          <span class="sr">Menu</span><span class="burger" aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </header>
  <main id="main">
{body}
  </main>
  <footer class="footer">
    <div class="wrap footer__grid">
      <div>
        <a class="logo logo--light" href="/"><span class="logo__mark" aria-hidden="true">C</span><span class="logo__text">Cool Beauty <em>Supply</em></span></a>
        <p class="footer__tag">Terre Haute's neighborhood beauty supply.</p>
        <p>{ADDRESS}<br><a href="{TEL}">{PHONE}</a></p>
      </div>
      <div>
        <h4>Shop</h4>
        <ul class="footer__links" data-footer-cats></ul>
      </div>
      <div>
        <h4>Help</h4>
        <ul class="footer__links">
          <li><a href="/contact/">Contact us</a></li>
          <li><a href="/contact/#visit">Hours & directions</a></li>
          <li><a href="/privacy-policy/">Privacy policy</a></li>
        </ul>
      </div>
    </div>
    <div class="wrap footer__base">© <span data-year></span> Cool Beauty Supply</div>
  </footer>
  <script src="/assets/data.js?v={V}"></script>
  <script src="/assets/holidays.js?v={V}"></script>
  <script src="/assets/app.js?v={V}"></script>
</body>
</html>
"""


def crumbs(items):
    parts = []
    for i, (label, href) in enumerate(items):
        if href and i < len(items) - 1:
            parts.append(f'<a href="{href}">{e(label)}</a>')
        else:
            parts.append(f'<span aria-current="page">{e(label)}</span>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + '<span aria-hidden="true">/</span>'.join(parts) + "</nav>"


def card(p, depts, sub_attr=True):
    tag = "" if p["s"] else '<span class="card__tag">Out of stock</span>'
    if not tag and p.get("r"):
        tag = f'<span class="card__tag card__tag--red">{e(p["r"])}</span>'
    img = f'<img src="{media(p["m"][0], 400, 400)}" alt="" loading="lazy" decoding="async" width="400" height="400">' if p["m"] else ""
    was = f'<s class="card__was">{e(p["cp"])}</s>' if p.get("cp") else ""
    sub = f' data-sub="{e(p.get("sub", ""))}"' if sub_attr else ""
    return (f'<a class="card" href="/product/{e(p["u"])}/" data-name="{e(p["n"].lower())}" data-price="{p["v"]}"{sub}>'
            f'<div class="card__img">{tag}{img}</div>'
            f'<div class="card__body"><span class="card__name">{e(p["n"])}</span>'
            f'<div class="card__foot"><span class="card__price">{was}{e(p["p"])}</span>'
            f'<span class="card__buy">View <span aria-hidden="true">→</span></span></div></div></a>')


def toolbar(subs, count, placeholder):
    chips = ""
    if subs:
        chips = ('<div class="chips" role="tablist" aria-label="Filter">'
                 '<button class="chip" role="tab" data-filter="" aria-selected="true">All</button>' +
                 "".join(f'<button class="chip" role="tab" data-filter="{e(s)}" aria-selected="false">{e(s)}</button>' for s in subs) +
                 "</div>")
    return f"""
      <div class="toolbar">
        <label class="search"><span class="sr">Search</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" placeholder="{e(placeholder)}" data-list-search autocomplete="off"></label>
        <label class="sort"><span>Sort</span>
          <select data-list-sort>
            <option value="">Featured</option><option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option><option value="az">Name: A–Z</option>
          </select></label>
      </div>
      {chips}
      <p class="results-note" aria-live="polite" data-list-note>{count} items</p>"""


def write(rel, content):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


# ------------------------------------------------------------------ build ---
def main():
    cat = json.load(open(os.path.join(ROOT, "data", "catalog.json"), encoding="utf-8"))
    depts = cat["departments"]            # ordered list
    dept_by_key = {d["key"]: d for d in depts}
    products = cat["products"]            # slug -> product
    brands = sorted(cat["brands"], key=lambda b: b["name"].lower())

    by_dept = {d["key"]: [] for d in depts}
    by_brand = {b["slug"]: [] for b in brands}
    for p in products.values():
        if p.get("dept") in by_dept:
            by_dept[p["dept"]].append(p)
        for bs in p.get("brands", []):
            if bs in by_brand:
                by_brand[bs].append(p)

    # wipe generated folders so removed products don't linger
    for d in ("shop", "product", "brands"):
        shutil.rmtree(os.path.join(ROOT, d), ignore_errors=True)

    # ---- /shop/ (all departments)
    tiles = []
    for d in depts:
        if d["key"] == "products":
            tiles.append(f'<a class="cat cat--type cat--wide" href="/shop/products/"><span class="cat__arrow" aria-hidden="true">→</span>'
                         f'<span class="cat__big">{len(by_dept["products"])}</span><span class="cat__name">Hair care products</span>'
                         f'<span class="cat__count">From {len(brands)} brands: shampoo, edge control, gels, oils, color & more</span></a>')
            continue
        items = by_dept[d["key"]]
        cover = next((p["m"][0] for p in items if p["m"]), None)
        img = f'<img src="{media(cover, 420, 420)}" alt="" loading="lazy" decoding="async">' if cover else ""
        tiles.append(f'<a class="cat" href="/shop/{d["key"]}/"><span class="cat__arrow" aria-hidden="true">→</span>{img}'
                     f'<span class="cat__name">{e(d["name"])}</span><span class="cat__count">{len(items)} items</span></a>')
    write("shop/index.html", page(
        "Shop all departments · Cool Beauty Supply",
        "Shop braiding hair, weave, human hair, crochet, lashes, bonnets, durags, hot tools and more at Cool Beauty Supply in Terre Haute.",
        f"""    <section class="page-hero page-hero--compact"><div class="wrap">
      {crumbs([("Home", "/"), ("Shop", None)])}
      <h1 class="page-hero__title">Shop all</h1>
      <p class="page-hero__lede">{sum(len(v) for v in by_dept.values())} products online across {len(depts)} departments, and thousands more in the store.</p>
    </div></section>
    <section class="section section--flush"><div class="wrap"><div class="cats">{''.join(tiles)}</div></div></section>""",
        current="shop"))

    # ---- /shop/<dept>/
    for d in depts:
        items = by_dept[d["key"]]
        subs = [s for s in d.get("subs", []) if any(p.get("sub") == s for p in items)]
        extra = (f' <a class="inline-link" href="/brands/">Browse by brand →</a>' if d["key"] == "products" else "")
        body = f"""    <section class="page-hero page-hero--compact"><div class="wrap">
      {crumbs([("Home", "/"), ("Shop", "/shop/"), (d["name"], None)])}
      <h1 class="page-hero__title">{e(d["name"])}</h1>
      <p class="page-hero__lede">{e(d.get("blurb", ""))}{extra}</p>
    </div></section>
    <section class="section section--flush" data-list><div class="wrap">
      {toolbar(subs, len(items), "Search " + d["name"].lower() + "…")}
      <div class="grid" data-list-grid>{''.join(card(p, depts) for p in items)}</div>
      <div class="empty" data-list-empty hidden><strong>No matches online.</strong><br>We carry much more in the store. Call <a href="{TEL}">{PHONE}</a> to check.</div>
    </div></section>"""
        write(f"shop/{d['key']}/index.html", page(
            f"{d['name']} · Cool Beauty Supply, Terre Haute",
            f"Shop {d['name'].lower()} at Cool Beauty Supply on Wabash Ave in Terre Haute. {d.get('blurb', '')}",
            body, current="shop"))

    # ---- /product/<slug>/
    brand_name = {b["slug"]: b["name"] for b in brands}
    for p in products.values():
        d = dept_by_key.get(p.get("dept"))
        trail = [("Home", "/"), ("Shop", "/shop/")]
        if d:
            trail.append((d["name"], f"/shop/{d['key']}/"))
        trail.append((p["n"], None))
        imgs = p["m"] or []
        main_img = (f'<img src="{media(imgs[0], 900, 900)}" alt="{e(p["n"])}" width="900" height="900" data-gallery-main>'
                    if imgs else '<div class="gallery__none">Photo coming soon</div>')
        thumbs = ""
        if len(imgs) > 1:
            cur = ' aria-current="true"'
            thumbs = '<div class="gallery__thumbs">' + "".join(
                f'<button type="button" data-gallery-thumb="{media(m, 900, 900)}" aria-label="Show photo {i + 1}"'
                f'{cur if i == 0 else ""}><img src="{media(m, 160, 160)}" alt="" loading="lazy" width="80" height="80"></button>'
                for i, m in enumerate(imgs)) + "</div>"
        brand_links = " ".join(f'<a class="pill" href="/brands/{e(bs)}/">{e(brand_name[bs])}</a>'
                               for bs in p.get("brands", []) if bs in brand_name)
        opts = ""
        if p.get("o"):
            names = " and ".join(o.lower() for o in p["o"])
            opts = f'<p class="product__note">🎨 Comes in more than one {e(names)}. Call or stop in and we\'ll help you pick.</p>'
        stock = ('<span class="stock stock--in">In stock online</span>' if p["s"]
                 else '<span class="stock stock--out">Out of stock online, call to check the store</span>')
        was = f'<s>{e(p["cp"])}</s> ' if p.get("cp") else ""
        related = [q for q in by_dept.get(p.get("dept"), []) if q["u"] != p["u"]][:8]
        rel_html = ""
        if related:
            rel_html = f"""
    <section class="section section--tint"><div class="wrap">
      <header class="section__head section__head--row"><div><p class="eyebrow">More like this</p><h2>You might also like.</h2></div>
      {f'<a class="btn btn--ghost" href="/shop/{d["key"]}/">All {e(d["name"].lower())} →</a>' if d else ''}</header>
      <div class="grid">{''.join(card(q, depts, sub_attr=False) for q in related)}</div>
    </div></section>"""
        body = f"""    <section class="wrap product">
      {crumbs(trail)}
      <div class="product__grid">
        <div class="gallery">
          <div class="gallery__main">{main_img}</div>
          {thumbs}
        </div>
        <div class="product__info">
          {f'<p class="eyebrow">{e(d["name"])}</p>' if d else ''}
          <h1 class="product__title">{e(p["n"])}</h1>
          <p class="product__price">{was}{e(p["p"])}</p>
          {stock}
          {opts}
          <div class="product__cta">
            <a class="btn btn--red" href="{TEL}">Call to order · {PHONE}</a>
            <a class="btn btn--ghost" href="{DIRECTIONS}" target="_blank" rel="noopener">Get directions</a>
          </div>
          <ul class="product__perks">
            <li>🚚 <span><b>Free delivery</b> in Terre Haute on orders $25+ (11 AM–6 PM, Mon–Sat)</span></li>
            <li>🎓 <span><b>Students save 10%</b> in store with a valid Rose-Hulman, Ivy Tech, ISU or SMWC ID</span></li>
            <li>🏬 <span><b>Pick it up</b> at 2253 Wabash Ave. Call ahead and we'll have it ready</span></li>
          </ul>
          {f'<div class="product__brands"><span>Brand</span>{brand_links}</div>' if brand_links else ''}
        </div>
      </div>
    </section>{rel_html}"""
        write(f"product/{p['u']}/index.html", page(
            f"{p['n']} · {p['p']} · Cool Beauty Supply",
            f"{p['n']}, {p['p']} at Cool Beauty Supply in Terre Haute. Call {PHONE} to order or pick up in store.",
            body, current="shop"))

    # ---- /brands/
    groups = {}
    for b in brands:
        letter = b["name"][0].upper() if b["name"][0].isalpha() else "#"
        groups.setdefault(letter, []).append(b)
    letters = "".join(f'<a href="#letter-{L}">{L}</a>' for L in groups)
    def brand_link(b):
        n = len(by_brand[b["slug"]])
        count = f" <small>{n}</small>" if n else ""
        return f'<a href="/brands/{e(b["slug"])}/" data-brand="{e(b["name"].lower())}">{e(b["name"])}{count}</a>'
    cols = "".join(
        f'<div class="brands__letter" id="letter-{L}"><h3>{L}</h3>' + "".join(brand_link(b) for b in bs) + "</div>"
        for L, bs in groups.items())
    write("brands/index.html", page(
        "Hair care brands A–Z · Cool Beauty Supply",
        f"{len(brands)} hair care brands at Cool Beauty Supply in Terre Haute, from shampoo and edge control to color, oils and grooming.",
        f"""    <section class="page-hero page-hero--compact"><div class="wrap">
      {crumbs([("Home", "/"), ("Brands", None)])}
      <h1 class="page-hero__title">Brands A–Z</h1>
      <p class="page-hero__lede">{len(brands)} hair care brands on our shelves: shampoo, conditioner, edge control, gels, oils, color, relaxers and grooming.</p>
    </div></section>
    <section class="section section--flush"><div class="wrap">
      <div class="toolbar"><label class="search"><span class="sr">Find a brand</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" placeholder="Find a brand…" data-brand-filter autocomplete="off"></label></div>
      <nav class="letters" aria-label="Jump to letter">{letters}</nav>
      <div class="brands brands--page">{cols}</div>
    </div></section>""",
        current="brands"))

    # ---- /brands/<slug>/
    for b in brands:
        items = by_brand[b["slug"]]
        if items:
            content = f"""{toolbar([], len(items), "Search " + b["name"] + "…")}
      <div class="grid" data-list-grid>{''.join(card(p, depts, sub_attr=False) for p in items)}</div>
      <div class="empty" data-list-empty hidden><strong>No matches online.</strong><br>Call <a href="{TEL}">{PHONE}</a> to check the store.</div>"""
        else:
            content = f"""<div class="empty empty--big"><strong>We carry {e(b["name"])} in the store.</strong><br>
        These products aren't listed online yet. Call <a href="{TEL}">{PHONE}</a> to check what's on the shelf, or stop by 2253 Wabash Ave.</div>"""
        write(f"brands/{b['slug']}/index.html", page(
            f"{b['name']} · Cool Beauty Supply, Terre Haute",
            f"Shop {b['name']} at Cool Beauty Supply on Wabash Ave in Terre Haute.",
            f"""    <section class="page-hero page-hero--compact"><div class="wrap">
      {crumbs([("Home", "/"), ("Brands", "/brands/"), (b["name"], None)])}
      <h1 class="page-hero__title">{e(b["name"])}</h1>
      <p class="page-hero__lede">{f"{len(items)} products online. Even more in the store." if items else "Available in store at 2253 Wabash Ave."}</p>
    </div></section>
    <section class="section section--flush" data-list><div class="wrap">
      {content}
    </div></section>""",
            current="brands"))

    # ---- assets/data.js for the home page
    home = {
        "cats": [{"key": d["key"], "name": d["name"], "count": len(by_dept[d["key"]]), "unit": "items", "brands": len(brands),
                  "cover": next((p["m"][0] for p in by_dept[d["key"]] if p["m"]), None)} for d in depts],
        "products": [{"n": p["n"], "p": p["p"], "u": p["u"], "i": p["m"][0], "c": p["dept"], "s": p["s"]}
                     for p in products.values() if p["m"] and p.get("dept") in by_dept],
        "brands": [{"n": b["name"], "u": b["slug"]} for b in brands],
    }
    write("assets/data.js", f"// Generated by tools/build.py from data/catalog.json on {date.today()}\n"
                            f"window.CBS={json.dumps(home, ensure_ascii=False, separators=(',', ':'))};\n")

    print(f"departments: {len(depts)}  products: {len(products)}  brands: {len(brands)} "
          f"({sum(1 for b in brands if by_brand[b['slug']])} with products online)  version: {V}")


if __name__ == "__main__":
    main()
