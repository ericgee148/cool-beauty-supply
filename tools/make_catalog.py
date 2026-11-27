#!/usr/bin/env python3
"""
Turn a raw store export (raw_catalog.json) into data/catalog.json for tools/build.py.

  python3 tools/make_catalog.py path/to/raw_catalog.json

Each product gets one department (the first department page it appeared on;
products found only on brand pages go to "Hair Care Products"), an optional
sub-section, and the list of brands whose page it appeared on.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DEPARTMENTS = [
    ("braid", "Braiding Hair", "Pre-stretched, pre-feathered and kids' braiding hair from X-Pression, Bobbi Boss, Outre, Spetra and more."),
    ("weave", "Synthetic Weave", "Premium fiber weave bundles in body wave, straight, curly and more."),
    ("human", "Human Hair", "Unprocessed natural human hair, Remy hair and closures."),
    ("crochet", "Crochet Hair", "Crochet locs, twists and curls for adults and kids."),
    ("boho", "Boho Braids", "Boho braid hair for that soft, curly-ended look."),
    ("lashes", "Lashes", "Strip lashes, press-on clusters, glue and lash tools from i-Envy, Ardell and more."),
    ("clip-human", "Human Hair Clip-Ins", "Human hair clip-in extensions for instant length and volume."),
    ("clip-syn", "Synthetic Clip-Ins", "Premium fiber clip-in extensions in a range of textures."),
    ("appliances", "Hot Tools & Clippers", "Flat irons, curling irons, dryers, clippers and trimmers."),
    ("tools", "Beauty & Hair Tools", "Brushes, combs, rollers, clips, nail and makeup tools, and more."),
    ("bonnets", "Bonnets & Caps", "Satin bonnets, sleep caps, wig caps and edge wraps."),
    ("durags", "Durags & Caps", "Silky and velvet durags, wave caps and skull caps."),
    ("mens", "Men's Grooming", "Wave brushes, beard care, razors and grooming essentials."),
    ("kids", "Kids", "Bonnets, durags and accessories sized for kids."),
    ("products", "Hair Care Products", "Shampoo, conditioner, edge control, gels, oils, color, relaxers and more."),
]
SUBS = {"human": ["Unprocessed Natural", "Remy", "Closures"], "crochet": ["Adults", "Kids"],
        "appliances": ["For her", "For him"], "tools": ["Hair tools", "Beauty tools"]}


def main(raw_path):
    raw = json.load(open(raw_path, encoding="utf-8"))
    products = {}

    for c in raw["categories"]:
        for p in c["products"]:
            q = products.setdefault(p["u"], dict(p, brands=[]))
            q.setdefault("dept", c["key"])
            if c["sub"] and "sub" not in q and q["dept"] == c["key"]:
                q["sub"] = c["sub"]

    brands, used = [], set()
    for b in raw["brands"]:
        name = b["name"].strip()
        # readable URL from the brand name (Wix used codes like "shop-49")
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower().replace("&", " and ").replace("'", "")).strip("-") or b["slug"]
        base, n = slug, 2
        while slug in used:
            slug, n = f"{base}-{n}", n + 1
        used.add(slug)
        brands.append({"name": name, "slug": slug})
        for p in b["products"]:
            q = products.setdefault(p["u"], dict(p, brands=[]))
            q.setdefault("dept", "products")
            if slug not in q["brands"]:
                q["brands"].append(slug)

    depts = [{"key": k, "name": n, "blurb": bl, "subs": SUBS.get(k, [])} for k, n, bl in DEPARTMENTS]
    out = {"source": "coolbeautysupply.org (Wix store)", "departments": depts, "brands": brands, "products": products}
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=0, sort_keys=True)
    counts = {}
    for p in products.values():
        counts[p["dept"]] = counts.get(p["dept"], 0) + 1
    print(f"{len(products)} unique products, {len(brands)} brands; by department: {counts}")


if __name__ == "__main__":
    main(sys.argv[1])
