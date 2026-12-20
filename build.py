"""
AttendanceSystem.lk static site builder.

Edit content in  src/pages/*.html  and shared layout in  src/layout.html,
then run:   python build.py
Output (deploy this folder):  public/

Each page file starts with a JSON block between <!--META and -->.
Keys: path, title, description, nav, crumb, h1 (unused), faq [[q, a], ...],
      schema [ extra JSON-LD objects ], preload (image path), ogimage.
Placeholders inside page bodies: {{root}} {{faq}} {{cta}} {{industries}} {{updated}}
"""
import json, re, html, datetime, pathlib

ROOT = pathlib.Path(__file__).parent
SRC, OUT = ROOT / "src", ROOT / "public"

SITE = {
    "url": "https://attendancesystem.lk/",
    "name": "AttendanceSystem.lk",
    "company": "APPLANTICS (Pvt) Ltd",
    # ---- Replace these with your real business details ----
    "reg_no": "PV 00334797",             # Companies Act No. 7 of 2007
    "phone": "+94 70 524 3021",          # new inquiries / sales (also WhatsApp)
    "phone_raw": "+94705243021",
    "phone_local": "070 524 3021",
    "service": "+94 77 271 8001",        # service hotline for existing users
    "service_raw": "+94772718001",
    "service_local": "077 271 8001",
    "email": "admin@attendancesystem.lk",
    "offices": [
        {"id": "head-office", "name": "Head Office", "street": "02 UB Wijekoon Street", "city": "Narammala",
         "region": "North Western Province", "postal": "60100"},
        {"id": "colombo-office", "name": "Colombo Office", "street": "101 Horton Place", "city": "Colombo 07",
         "region": "Western Province", "postal": "00700"},
    ],
    "sameAs": [
        "https://www.facebook.com/attendancesystem.lk",
        "https://www.linkedin.com/company/applantics",
        "https://www.youtube.com/@attendancesystemlk",
    ],
}
UPDATED = datetime.date.today()


def source_date(f):
    """When a page's source last really changed: today if it has uncommitted edits, else its last commit date.
    Used for sitemap <lastmod> and dateModified, so search engines see true dates instead of the build date."""
    import subprocess
    try:
        rel = f.relative_to(ROOT).as_posix()
        git = lambda *a: subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
        if git("status", "--porcelain", "--", rel):
            return UPDATED
        d = git("log", "-1", "--format=%cs", "--", rel)
        return datetime.date.fromisoformat(d) if d else UPDATED
    except Exception:
        return UPDATED


def org_graph():
    u = SITE["url"]
    return [
        {
            "@type": "Organization",
            "@id": u + "#org",
            "name": SITE["name"],
            "legalName": SITE["company"],
            "identifier": {"@type": "PropertyValue", "propertyID": "Company registration number (Registrar of Companies, Sri Lanka)", "value": SITE["reg_no"]},
            "url": u,
            # Google needs a raster logo (PNG/JPG, 112 px or more); it ignores SVG here
            "logo": {"@type": "ImageObject", "url": u + "assets/img/app-icon-512.png", "width": 512, "height": 512},
            "image": u + "assets/img/og-attendancesystem-lk.jpg",
            "email": SITE["email"],
            "telephone": SITE["phone"],
            "sameAs": SITE["sameAs"],
            "areaServed": {"@type": "Country", "name": "Sri Lanka"},
            "address": {"@type": "PostalAddress", "streetAddress": SITE["offices"][0]["street"],
                        "addressLocality": SITE["offices"][0]["city"], "addressRegion": SITE["offices"][0]["region"],
                        "postalCode": SITE["offices"][0]["postal"], "addressCountry": "LK"},
            "contactPoint": [
                {"@type": "ContactPoint", "telephone": SITE["phone"], "email": SITE["email"], "contactType": "sales",
                 "areaServed": "LK", "availableLanguage": ["English", "Sinhala", "Tamil"]},
                {"@type": "ContactPoint", "telephone": SITE["service"], "contactType": "technical support",
                 "areaServed": "LK", "availableLanguage": ["English", "Sinhala", "Tamil"]},
            ],
        },
    ] + [
        {
            "@type": "LocalBusiness",
            "@id": u + "#" + o["id"],
            "name": f'{SITE["name"]} by {SITE["company"]} ({o["name"]})',
            "url": u,
            "image": u + "assets/img/og-attendancesystem-lk.jpg",
            "telephone": SITE["phone"],
            "email": SITE["email"],
            "priceRange": "LKR 4,900 – 65,500",  # cloud plans per month to the dearest machine
            "address": {
                "@type": "PostalAddress",
                "streetAddress": o["street"],
                "addressLocality": o["city"],
                "addressRegion": o["region"],
                "postalCode": o["postal"],
                "addressCountry": "LK",
            },
            "areaServed": ["Colombo", "Gampaha", "Kandy", "Galle", "Kurunegala", "Negombo", "Jaffna", "Matara", "Sri Lanka"],
            "openingHoursSpecification": [{
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "opens": "08:30", "closes": "17:30"}],
            "parentOrganization": {"@id": u + "#org"},
        } for o in SITE["offices"]
    ] + [
        {
            "@type": "WebSite",
            "@id": u + "#website",
            "url": u,
            "name": SITE["name"],
            "inLanguage": "en-LK",
            "publisher": {"@id": u + "#org"},
        },
    ]


def faq_html(faq):
    if not faq:
        return ""
    out = ['<div class="faq">']
    for i, (q, a) in enumerate(faq):
        op = " open" if i == 0 else ""
        out.append(f'<details{op}><summary>{html.escape(q)}</summary><div class="a"><p>{a}</p></div></details>')
    out.append("</div>")
    return "\n".join(out)


def strip_tags(s):
    return re.sub(r"<[^>]+>", "", s)


AUTHOR = "AttendanceSystem.lk HR & Payroll Team"


def word_count(s):
    return len(strip_tags(re.sub(r"<(script|style|svg)[\s\S]*?</\1>", "", s)).split())


def small_img(path):
    """600 px copy of a blog image made by optimize-images.py, if it exists."""
    small = re.sub(r"\.webp$", "-600.webp", path)
    return small if small != path and (OUT / small).exists() else path


def srcset_attr(root, path):
    small = small_img(path)
    if small == path:
        return ""
    return (f' srcset="{root}{small} 600w, {root}{path} 1200w"'
            ' sizes="(max-width: 820px) 100vw, 760px"')


def post_card(root, post):
    b = post["blog"]
    return (f'<a class="card card-link post-card reveal" href="{root}{post["path"]}">'
            + (f'<img class="post-card-image" src="{root}{small_img(b["image"])}" alt="" width="1200" height="675" loading="lazy" decoding="async">' if b.get("image") else
               f'<span class="post-card-image post-card-ph" aria-hidden="true"><svg><use href="#{b.get("icon", "i-doc")}"/></svg></span>') +
            f'<span class="post-cat">{html.escape(b["category"])}</span>'
            f'<h3>{html.escape(post["h1"])}</h3><p>{html.escape(b["excerpt"])}</p>'
            f'<span class="more">Read article <svg width="16" height="16" aria-hidden="true"><use href="#i-arrow"/></svg></span></a>')


def cards_section(root, posts, eyebrow, title, sid):
    if not posts:
        return ""
    return (f'<section class="section reading" aria-labelledby="{sid}"><div class="container">'
            f'<div class="section-head"><span class="eyebrow">{eyebrow}</span><h2 id="{sid}">{title}</h2></div>'
            f'<div class="grid g3">' + "".join(post_card(root, p) for p in posts) + '</div></div></section>')


def related_posts(post, posts, n=3):
    if post["blog"].get("related"):
        by_path = {p["path"]: p for p in posts}
        return [by_path[x] for x in post["blog"]["related"] if x in by_path][:n]
    tags = set(post["blog"].get("tags", []))
    scored = [(len(tags & set(p["blog"].get("tags", []))), -p["blog"].get("order", 99), p) for p in posts if p["path"] != post["path"]]
    scored.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [t[2] for t in scored[:n]]


def blog_shell(root, meta, body, crumbs_html, posts):
    b = meta["blog"]
    words = word_count(body)
    mins = max(4, round(words / 200))
    date_h = datetime.date.fromisoformat(b["date"]).strftime("%d %B %Y")
    upd = datetime.date.fromisoformat(b.get("updated", b["date"])).strftime("%d %B %Y")
    toc = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)
    toc_html = ('<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ol>' +
                "".join(f'<li><a href="#{i}">{strip_tags(t)}</a></li>' for i, t in toc) + '</ol></nav>') if toc else ""
    take = ""
    if b.get("takeaways"):
        take = ('<div class="takeaways"><p class="tk-title"><svg aria-hidden="true"><use href="#i-check"/></svg>Key takeaways</p><ul>' +
                "".join(f"<li>{t}</li>" for t in b["takeaways"]) + "</ul></div>")
    sources = ""
    if b.get("sources"):
        sources = ('<div class="sources"><h2 id="sources">Sources and further reading</h2><ul>' +
                   "".join(f'<li><a href="{u}" target="_blank" rel="noopener nofollow">{html.escape(n)}</a></li>' for n, u in b["sources"]) + "</ul></div>")
    author = (f'<aside class="author-box"><span class="ab-ico"><img src="{root}assets/img/logo.svg" alt="" width="40" height="40"></span><div>'
              f'<p class="ab-name">Written by the {AUTHOR}</p>'
              f'<p>Our team at {SITE["company"]} supplies, installs and supports fingerprint attendance machines, HR and payroll software for businesses across Sri Lanka. '
              f'This article draws on that day-to-day implementation work. Payroll, tax and labour figures are checked against official sources such as the Central Bank EPF Department, the ETF Board, the Inland Revenue Department and the Department of Labour.</p>'
              f'<p class="ab-meta">Reviewed by the {SITE["company"]} payroll team · Last reviewed {upd}</p></div></aside>')
    disclaimer = '<p class="post-note">This article is general information for Sri Lankan employers, not legal or tax advice. Laws and rates change, so confirm details with the relevant authority or a qualified adviser before acting.</p>'
    hero = (f'<section class="page-hero post-hero"><div class="container">{crumbs_html}'
            f'<span class="post-cat">{html.escape(b["category"])}</span><h1>{meta["h1"]}</h1>'
            f'<p class="lead">{html.escape(b["excerpt"])}</p>'
            f'<p class="post-meta"><span>By <strong>{AUTHOR}</strong></span><span>Published {date_h}</span>'
            + (f'<span>Updated {upd}</span>' if upd != date_h else "") +
            f'<span>{mins} min read</span></p></div></section>')
    figure = ""
    if b.get("image"):
        figure = (f'<figure class="post-figure"><img src="{root}{b["image"]}" alt="{html.escape(b.get("image_alt", strip_tags(meta["h1"])))}" '
                  f'width="{b.get("image_w", 1200)}" height="{b.get("image_h", 675)}"{srcset_attr(root, b["image"])} fetchpriority="high"></figure>')
    article = (f'<article class="section post"><div class="container post-grid">{toc_html}'
               f'<div class="prose post-body">{figure}{take}{body}{sources}{author}{disclaimer}</div></div></article>')
    rel = cards_section(root, related_posts(meta, posts), "Keep reading", "Related articles", "related-title")
    faq = ""
    if meta.get("faq"):
        faq = ('<section class="section section-alt" id="faq" aria-labelledby="faq-title"><div class="container">'
               '<div class="section-head"><span class="eyebrow">FAQ</span><h2 id="faq-title">Frequently asked questions</h2></div>'
               '{{faq}}</div></section>')
    return hero + article + faq + rel + "{{cta}}", words


def asset_version(rel):
    import hashlib
    f = OUT / rel
    return hashlib.md5(f.read_bytes()).hexdigest()[:10] if f.exists() else "1"


def poster_version():
    import hashlib
    # one tag for all route posters: the hash of every poster's hash, in name order (the same rule as the ?v= in flight.css)
    names = sorted((OUT / "assets/img/flight").glob("poster-*.webp"))
    return hashlib.md5("".join(hashlib.md5(p.read_bytes()).hexdigest() for p in names).encode()).hexdigest()[:10] if names else "1"


FLIGHT_ROUTES = {
    "": "home", "attendance-management-system/": "attendance", "fingerprint-machine-sri-lanka/": "machines",
    "shop/": "shop", "biometric-attendance-system-sri-lanka/": "biometric",
    "face-recognition-attendance-system-sri-lanka/": "face", "payroll-system-sri-lanka/": "payroll",
    "hr-system-sri-lanka/": "hr", "pricing/": "pricing", "industries/": "industries", "contact/": "contact",
    "guides/": "guides", "blog/": "blog", "404.html": "lost",
}


def flight_route(path):
    """Which stretch of the 3D flight (ROUTES in assets/js/flight.js) runs behind this page."""
    import zlib
    if path in FLIGHT_ROUTES:
        return FLIGHT_ROUTES[path]
    if path.startswith("shop/"):
        return "product"
    if path.startswith("guides/"):
        return "guide"
    if path.startswith("blog/"):
        return "post-" + "abcd"[zlib.crc32(path.encode("utf-8")) % 4]
    return "default"


def build():
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    # cache-busting: the version changes whenever the file changes, so browsers always load the latest CSS/JS
    ASSET_VER = {"css": asset_version("assets/css/style.css"), "js": asset_version("assets/js/main.js")}
    layout = (layout.replace('assets/css/style.css"', f'assets/css/style.css?v={ASSET_VER["css"]}"')
                    .replace('assets/js/main.js"', f'assets/js/main.js?v={ASSET_VER["js"]}"')
                    .replace('assets/css/flight.css"', f'assets/css/flight.css?v={asset_version("assets/css/flight.css")}"')
                    .replace('assets/js/flight.js"', f'assets/js/flight.js?v={asset_version("assets/js/flight.js")}"')
                    .replace('assets/js/office.js"', f'assets/js/office.js?v={asset_version("assets/js/office.js")}"')
                    .replace("{{posterv}}", poster_version()))
    partials = {p.stem: p.read_text(encoding="utf-8") for p in (SRC / "partials").glob("*.html")}
    sitemap = []
    entries = []
    for f in sorted((SRC / "pages").glob("*.html")):
        raw = f.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--META\s*(\{.*?\})\s*-->", raw, re.S)
        entries.append((json.loads(m.group(1)), raw[m.end():], f))
    posts = sorted([mt for mt, *_ in entries if mt.get("blog")], key=lambda p: (p["blog"]["date"], -p["blog"].get("order", 99)), reverse=True)
    for meta, body, src in entries:
        changed = source_date(src)
        if meta.get("blog"):
            changed = max(changed, datetime.date.fromisoformat(meta["blog"].get("updated", meta["blog"]["date"])))
        path = meta["path"]  # "" for home, "pricing/" etc, "404.html" special
        depth = path.count("/")
        root = "../" * depth if depth else "./"
        if path == "404.html":
            root = "/"  # served at any URL, so use absolute paths
        canonical = SITE["url"] + (path if path != "404.html" else "")

        graph = org_graph()
        if path and path != "404.html":
            items = [{"@type": "ListItem", "position": 1, "name": "Home", "item": SITE["url"]}]
            parts = meta.get("crumbs", [[meta.get("crumb", meta["title"]), path]])
            for i, (name, p) in enumerate(parts, start=2):
                items.append({"@type": "ListItem", "position": i, "name": name, "item": SITE["url"] + p})
            graph.append({"@type": "BreadcrumbList", "itemListElement": items})
            crumbs_html = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="' + root + '">Home</a></li>' + "".join(
                f'<li><a href="{root}{p}"' + (' aria-current="page"' if p == path else "") + f">{html.escape(n)}</a></li>" for n, p in parts) + "</ol></nav>"
        else:
            crumbs_html = ""
        if meta.get("blog"):
            if meta["blog"].get("image") and not meta.get("ogimage"):
                meta["ogimage"] = meta["blog"]["image"]
            body, words = blog_shell(root, meta, body, crumbs_html, posts)
            b = meta["blog"]
            graph.append({
                "@type": "BlogPosting", "@id": canonical + "#article", "headline": strip_tags(meta["h1"]),
                "description": meta["description"], "image": SITE["url"] + meta.get("ogimage", "assets/img/og-attendancesystem-lk.jpg"),
                "datePublished": b["date"], "dateModified": b.get("updated", b["date"]),
                "author": {"@type": "Organization", "name": AUTHOR, "url": SITE["url"] + "blog/", "parentOrganization": {"@id": SITE["url"] + "#org"}},
                "publisher": {"@id": SITE["url"] + "#org"}, "mainEntityOfPage": {"@id": canonical + "#webpage"},
                "articleSection": b["category"], "keywords": ", ".join(b.get("keywords", [])), "wordCount": words, "inLanguage": "en-LK",
                "isPartOf": {"@id": SITE["url"] + "blog/#blog"},
            })
        graph.append({
            "@type": "WebPage", "@id": canonical + "#webpage", "url": canonical, "name": meta["title"],
            "description": meta["description"], "inLanguage": "en-LK", "isPartOf": {"@id": SITE["url"] + "#website"},
            "dateModified": changed.isoformat(), "about": {"@id": SITE["url"] + "#org"},
            "primaryImageOfPage": SITE["url"] + "assets/img/og-attendancesystem-lk.jpg",
        })
        if meta.get("faq"):
            graph.append({"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip_tags(a)}}
                for q, a in meta["faq"]]})
        graph.extend(meta.get("schema", []))
        ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)

        by_path = {p["path"]: p for p in posts}
        reading = [by_path[x] for x in meta.get("reading", []) if x in by_path]
        body = (body.replace("{{reading}}", cards_section(root, reading, "From the blog", "Related reading", "reading-title"))
                    .replace("{{latestposts}}", cards_section(root, [by_path[x] for x in meta.get("featured", []) if x in by_path] or posts[:3], "From the blog", "Latest HR, payroll &amp; attendance articles", "latest-title"))
                    .replace("{{bloglist}}", '<div class="grid g3 post-list">' + "".join(post_card(root, p) for p in posts) + "</div>"))
        body = (body.replace("{{faq}}", faq_html(meta.get("faq")))
                    .replace("{{cta}}", partials.get("cta", ""))
                    .replace("{{industries}}", partials.get("industries", ""))
                    .replace("{{products}}", partials.get("products", ""))
                    .replace("{{crumbs}}", crumbs_html)
                    .replace("{{updated}}", changed.strftime("%d %B %Y")))
        preload = ""
        if meta.get("preload"):
            preload = f'<link rel="preload" as="image" href="{root}{meta["preload"]}" fetchpriority="high">'
        page = (layout.replace("{{content}}", body)
                      .replace("{{title}}", html.escape(meta["title"]))
                      .replace("{{description}}", html.escape(meta["description"]))
                      .replace("{{canonical}}", canonical)
                      .replace("{{robots}}", meta.get("robots", "index, follow, max-image-preview:large, max-snippet:-1"))
                      .replace("{{preload}}", preload)
                      .replace("{{jsonld}}", ld)
                      .replace("{{ogimage}}", SITE["url"] + meta.get("ogimage", "assets/img/og-attendancesystem-lk.jpg"))
                      .replace("{{phone}}", SITE["phone_local"]).replace("{{phone_raw}}", SITE["phone_raw"])
                      .replace("{{service}}", SITE["service_local"]).replace("{{service_raw}}", SITE["service_raw"])
                      .replace("{{email}}", SITE["email"]).replace("{{reg_no}}", SITE["reg_no"]).replace("{{company}}", SITE["company"])
                      .replace("{{route}}", flight_route(path))
                      .replace("{{root}}", root))
        # mark active nav item
        nav = meta.get("nav", "")
        if nav:
            page = page.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"')
        page = re.sub(r' data-nav="[^"]*"', "", page)
        if path == "404.html":
            # served at any missing URL with noindex: a canonical (or hreflang/og:url) here would point at the homepage and mix signals
            page = re.sub(r'<link rel="(?:canonical|alternate)"[^>]*>\n|<meta property="og:url"[^>]*>\n', "", page)

        dest = OUT / (path + "index.html" if not path.endswith(".html") else path)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(page, encoding="utf-8")
        if path != "404.html" and "noindex" not in meta.get("robots", ""):
            sitemap.append((canonical, meta.get("priority", "0.8"), changed))
        print("built", dest.relative_to(ROOT))

    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, pr, day in sitemap:
        sm.append(f"  <url><loc>{loc}</loc><lastmod>{day.isoformat()}</lastmod><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    (OUT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    print("built public/sitemap.xml")


if __name__ == "__main__":
    build()
