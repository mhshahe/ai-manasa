# -*- coding: utf-8 -*-
"""Build the static Arabic website under docs/ (ready for GitHub Pages).

Pages : index.html, lessons.html, units/unit1..7.html, glossary.html, cards.html,
        exams.html, interactive.html, about.html
Assets: assets/style.css, assets/content.css, assets/app.js, assets/fonts/*, assets/img/*
Exams : copies of output/ interactive viewer, booklets, keys, QA reports under docs/exams/
Run   : python3 build_site.py   (after the exam outputs are built)
"""
import glob
import html, json, math, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import load_units, ROOT

DOCS = os.path.join(ROOT, "docs")
OUT = os.path.join(ROOT, "output")
SRC_SITE = os.path.join(ROOT, "src", "site")
PARMAGA = os.path.join(SRC_SITE, "parmaga")
SUBJECT = "البرمجة والذكاء الاصطناعي"
GRADE = "الصف الثاني الثانوي — البكالوريا المصرية"
SITE_NAME = "منهج البرمجة والذكاء الاصطناعي"

TEACHER = "المهندس محمد محمود شاهين"
ROLE = "خبير البرمجة والذكاء الاصطناعي"
ORG = "وزارة التربية والتعليم — إدارة قلين التعليمية"
PHONES = ["01029966799", "01043647668", "01013077856"]
WHATSAPP = "201029966799"
EMAIL = "mhshahen6@gmail.com"
GITHUB = "https://github.com/mhshahe"
LINKS = {
    "cv": "https://mhshahe.github.io/cv/",
    "cover": "https://mhshahe.github.io/cover_letter/",
    "project": "https://mhshahe.github.io/project/",
    "unit1": "https://mhshahe.github.io/unit1/",
    "unit2": "https://mhshahe.github.io/unit2/",
    "unit3": "https://mhshahe.github.io/unit3/",
    "cpp": "https://github.com/mhshahe/c",
    "azkar": "https://github.com/mhshahe/Azkar",
    "qureo": "https://github.com/mhshahe/qureo",
}
# رابط الموقع بعد النشر على GitHub Pages (عدّله إن اختلف اسم المستودع)
SITE_ORIGIN = "https://mhshahe.github.io/ai-manasa/"

# المعمل الافتراضي: كل وحدة ومعملها المناسب
LAB_FOR_UNIT = {1: "lab-ml", 2: "lab-crypto", 3: "lab-web", 4: "lab-ux",
                5: "lab-data", 6: "lab-data", 7: "lab-ml"}
LABS = [
    ("lab-crypto", "مختبر التشفير", "شفّر رسالة بمفتاح قيصر واكتشف كيف يحمي المفتاح نفسه البيانات.", "الوحدة 2 — أمن الشبكات", "shield"),
    ("lab-web", "مختبر الويب", "شاهد رحلة طلب الصفحة من المتصفح إلى الخادم والعودة خطوة بخطوة.", "الوحدة 3 — تطبيقات الويب", "globe"),
    ("lab-ux", "مختبر تجربة المستخدم", "قارن صفحة «قبل» بصفحة «بعد» وفق مبادئ التصميم الأربعة CRAP.", "الوحدة 4 — تصميم الويب", "spark"),
    ("lab-data", "مختبر البيانات", "جرّب المتوسط والوسيط ورسم الأعمدة، وشاهد أثر القيمة الشاذة.", "الوحدتان 5 و6 — البيانات والإحصاء", "chart"),
    ("lab-ml", "مختبر تعلّم الآلة", "أضف نقاطًا ودرّب مصنفًا خطيًا يرسم حدّ القرار بنفسه.", "الوحدتان 1 و7 — الذكاء الاصطناعي", "cpu"),
]
UNIT_SHORT = {1: ("تكنولوجيا", "المعلومات"), 2: ("أمن", "الشبكات"), 3: ("تطبيقات", "الويب"),
              4: ("الوسائط", "وتجربة المستخدم"), 5: ("جمع", "البيانات"), 6: ("الإحصاء", "والتحليل"), 7: ("الذكاء", "الاصطناعي")}

UNIT_DESC = {
    1: "تطور تكنولوجيا المعلومات والتحول الاجتماعي، كيف يعمل الذكاء الاصطناعي، تطبيقاته في الحياة والصناعة، وأخلاقياته.",
    2: "تقنيات التشفير والمصادقة، تصميم أمن الشبكات، والاستجابة للحوادث وإدارة المخاطر.",
    3: "البنية العامة لتطبيقات الويب، طرق الاتصال بين العميل والسيرفر، وأساسيات الواجهة الأمامية.",
    4: "أنواع الوسائط وخصائصها، تصميم المعلومات وتجربة المستخدم، تقييم المواقع، والتحسين التكراري.",
    5: "طرق جمع البيانات والمعاينة، تنقية البيانات وتحويلها، والبيانات المفتوحة وواجهات برمجة التطبيقات.",
    6: "الاستدلال الإحصائي واختبار الفرضيات، تحليل الانحدار وتقييمه، والتمثيل المرئي وسرد القصة بالبيانات.",
    7: "أساسيات التعلّم الآلي وأنواعه، الشبكات العصبية والتعلّم العميق، ونماذج اللغة الكبيرة والذكاء التوليدي.",
}
UNIT_ICON_PATHS = {
    1: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="10" y="10" width="4" height="4" rx=".6"/>',
    2: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 7.6 7.5 9.5 4.4-1.9 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    3: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M2.5 9h19"/><path d="m9.5 12.5-2.5 2.5 2.5 2.5M14.5 12.5l2.5 2.5-2.5 2.5M13 12l-2 6"/>',
    4: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/><circle cx="17.3" cy="8.3" r="1" fill="currentColor" stroke="none"/>',
    5: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/><path d="M4.5 11.5v6c0 1.7 3.4 3 7.5 3 1 0 2-.1 2.9-.3"/>',
    6: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6" stroke-width="2.4"/>',
    7: '<circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><circle cx="12" cy="12" r="2.4"/><circle cx="18" cy="7" r="2"/><circle cx="18" cy="17" r="2"/><path d="M8 8.2 10 10.6M8 15.8l2-2.6M14 10.6l2.2-2.4M14 13.4l2.2 2.4"/>',
}
UI_PATHS = {
    "book": '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    "glossary": '<path d="M2.5 5.5h6.5a3 3 0 0 1 3 3V20a2.3 2.3 0 0 0-2.3-2.2H2.5z"/><path d="M21.5 5.5H15a3 3 0 0 0-3 3V20a2.3 2.3 0 0 1 2.3-2.2h7.2z"/>',
    "exam": '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="m9 13 2 2 4-4.5"/>',
    "monitor": '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    "print": '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    "check": '<circle cx="12" cy="12" r="9"/><path d="m8.3 12.4 2.5 2.5 4.8-5.2"/>',
    "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    "spark": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    "pdf": '<path d="M6 2.5h8L19 7.5v14H6z"/><path d="M14 2.5v5h5"/><path d="M9 13h6M9 17h6"/>',
    "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "cards": '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    "link": '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.2-1.2"/>',
    "phone": '<path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z"/>',
    "chat": '<path d="M21 12a8.5 8.5 0 0 1-12.5 7.5L4 21l1.5-4.5A8.5 8.5 0 1 1 21 12z"/><path d="M8.5 11.5h7M8.5 14.5h4.5"/>',
    "code": '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    "home": '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>',
    "cert": '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
    "file": '<path d="M6 2.5h8L19 7.5v14H6z"/><path d="M14 2.5v5h5"/>',
    "lab": '<path d="M9 3h6M10 3v6.5L4.8 18a2.5 2.5 0 0 0 2.2 3.5h10a2.5 2.5 0 0 0 2.2-3.5L14 9.5V3"/><path d="M8.2 15h7.6"/>',
    "map": '<circle cx="12" cy="10" r="2.5"/><circle cx="5" cy="5.5" r="2"/><circle cx="19" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="18.5" r="2"/><path d="M10 8.6 6.8 6.6M14 8.6l3.2-2M10.6 11.8 7.3 16.8M13.4 11.8l3.3 5"/>',
    "quiz": '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="M9.6 11a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.2 1-1.2 1.8"/><circle cx="12" cy="17.4" r=".7" fill="currentColor" stroke="none"/>',
    "audio": '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    "megaphone": '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M15 8.5v7"/><path d="M18 9.5a3.6 3.6 0 0 1 0 5"/><path d="M7 14v4.5"/>',
    "shield": '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 7.6 7.5 9.5 4.4-1.9 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
    "cpu": '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="10" y="10" width="4" height="4" rx=".6"/>',
    "chart": '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6" stroke-width="2.4"/>',
}


def term_of(n):
    """Return the term label for a unit number (1-4 -> term 1, 5-7 -> term 2)."""
    return "الترم الأول" if n <= 4 else "الترم الثاني"


def ico(key, paths=None):
    p = paths if paths is not None else UI_PATHS.get(key, "")
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>')


def unit_icon(n):
    return ico("u", UNIT_ICON_PATHS[n])


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(content)


def article_html(raw):
    m = re.search(r"(?is)<article[^>]*>(.*?)</article>", raw)
    a = m.group(1) if m else raw
    a = a.split('<div class="ebc-share')[0]
    a = re.sub(r"(?is)<style[^>]*>.*?</style>", "", a)
    return a


def plain(s):
    s = re.sub(r"(?s)<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def wrap_tables(a):
    def repl(m):
        table = m.group(1)
        cap = m.group(2) or ""
        return f'<div class="table-wrap">{table}</div>{cap}'
    a = re.sub(
        r'(?is)<figure class="wp-block-table">\s*(<table.*?</table>)\s*(<figcaption>.*?</figcaption>)?\s*</figure>',
        repl, a)
    return a


def rewrite_links(a, depth):
    base = "../" * depth

    def map_href(h):
        h = html.unescape(h)
        m = re.match(r"^(?:https?://(?:www\.)?elbakalorya\.com)?/dars-bermaga-(\d)-(\d)/?$", h)
        if m:
            return f"unit{m.group(1)}.html#lesson-{m.group(1)}-{m.group(2)}" if depth == 1 else f"units/unit{m.group(1)}.html#lesson-{m.group(1)}-{m.group(2)}"
        if re.match(r"^(?:https?://(?:www\.)?elbakalorya\.com)?/mostalahat-bermaga/?$", h):
            return base + "glossary.html"
        if re.match(r"^(?:https?://(?:www\.)?elbakalorya\.com)?/manhag-bermaga-tanya-bac/?$", h):
            return base + "index.html#curriculum"
        if h.startswith("/"):
            return "https://elbakalorya.com" + h
        return h

    return re.sub(r'href="([^"]+)"', lambda m: 'href="' + map_href(m.group(1)) + '"', a)


def clean_lesson(raw, depth=1):
    a = article_html(raw)
    m = re.search(r'(?is)<figure class="wp-block-table">\s*<table>.*?في الكتاب العربي.*?</table>\s*</figure>', a)
    if m:
        a = a[:m.start()] + a[m.end():]
    a = wrap_tables(a)
    a = rewrite_links(a, depth)
    a = re.sub(r"(?is)<p>\s*</p>", "", a)
    return a.strip()


def esc(s):
    return html.escape(str(s), quote=True)


def lesson_question(code):
    p = os.path.join(SRC_SITE, f"dars-bermaga-{code}.html")
    if not os.path.exists(p):
        return ""
    m = re.search(r'<meta name="description" content="([^"]*)"', read(p))
    if not m:
        return ""
    d = html.unescape(m.group(1))
    d = re.sub(r"^شرح درس \S+ برمجة تانية بكالوريا:\s*", "", d)
    return d.strip()


def load_audio_manifests():
    """Audio manifests fetched from parmaga.com (page lists per language)."""
    try:
        return json.load(open(os.path.join(PARMAGA, "audio.json"), encoding="utf-8"))
    except Exception:
        return {}


def parse_parmaga():
    """Bilingual page-by-page transcripts collected from parmaga.com (term 1)."""
    out = {}
    audio = load_audio_manifests()
    for path in sorted(glob.glob(os.path.join(PARMAGA, "t1-c*-l*.html"))):
        fn = os.path.basename(path)
        m = re.match(r"t1-c(\d)-l(\d)\.html", fn)
        if not m:
            continue
        code = f"{m.group(1)}-{m.group(2)}"
        raw = read(path)
        cu = re.search(r'<link rel="canonical" href="([^"]+)"', raw)
        pages = []
        for pm in re.finditer(r'(?s)<li class="lesson-page"[^>]*data-page-index="(\d+)"[^>]*>(.*?)</li>', raw):
            no = int(pm.group(1))
            tm = re.search(r'(?s)<div class="transcript-body">(.*?)</div>', pm.group(2))
            if not tm:
                continue
            inner = tm.group(1).strip()
            inner = re.sub(r' lang="(ar|en)" dir="(rtl|ltr)"', r' lang="\1"', inner)
            inner = re.sub(r"\s*<p[^>]*>\s*</p>", "", inner)
            title = ""
            hm = re.search(r"(?s)<h3[^>]*>(.*?)</h3>", inner)
            if hm:
                title = plain(hm.group(1))
            pages.append({"no": no, "html": inner, "title": title})
        if pages:
            a = audio.get(code) or {}
            au = None
            if a.get("base"):
                au = {"base": "https://parmaga.com" + a["base"], "ver": a.get("ver", ""),
                      "ar": a.get("ar", []), "en": a.get("en", [])}
            out[code] = {"url": cu.group(1) if cu else "", "pages": pages, "audio": au,
                         "chars": sum(len(plain(p["html"])) for p in pages)}
    return out


def pm_box(code, pm):
    au = pm.get("audio")
    pages_html = []
    for p in pm["pages"]:
        no = p["no"]
        aud = ""
        flag = ""
        if au:
            btns = []
            if no in au["ar"]:
                btns.append(f'<button type="button" class="pm-aud-btn" data-aud-lang="ar" data-aud-page="{no}">▶ استمع — عربي</button>')
            if no in au["en"]:
                btns.append(f'<button type="button" class="pm-aud-btn" data-aud-lang="en" data-aud-page="{no}">▶ Listen — English</button>')
            if btns:
                aud = '<div class="pm-page-aud">' + "".join(btns) + '</div>'
                flag = '<span class="pm-aud-flag" title="مع تسجيل صوتي">🔊</span>'
        pages_html.append(
            f'<details class="pm-page"><summary><span class="pm-no">{no}</span>'
            f'<span class="pm-t">{esc(p["title"] or ("صفحة " + str(no)))}</span>{flag}</summary>'
            f'<div class="pm-body">{p["html"]}{aud}</div></details>')
    n = len(pm["pages"])
    url = pm["url"] or "https://parmaga.com/"
    player = ""
    if au:
        ar_csv = ",".join(str(x) for x in au["ar"])
        en_csv = ",".join(str(x) for x in au["en"])
        n_ar, n_en = len(au["ar"]), len(au["en"])
        player = (
            f'<div class="pm-player" data-base="{esc(au["base"])}" data-ver="{esc(au["ver"])}" '
            f'data-ar="{ar_csv}" data-en="{en_csv}">'
            '<div class="pm-player-row">'
            '<button type="button" class="btn btn-navy pm-play">▶ استمع للشرح كاملًا</button>'
            '<div class="pm-aud-lang" role="group" aria-label="لغة التسجيل الصوتي">'
            '<button type="button" data-lang="ar" class="active">عربي</button>'
            '<button type="button" data-lang="en">English</button></div>'
            '<span class="pm-player-now" aria-live="polite"></span>'
            '<button type="button" class="pm-step" data-step="-1">◀ السابقة</button>'
            '<button type="button" class="pm-step" data-step="1">التالية ▶</button></div>'
            '<audio class="pm-audio-el" controls preload="none" aria-label="التسجيل الصوتي لشرح الدرس"></audio>'
            f'<p class="pm-player-note">🔊 تسجيل صوتي لكل صفحة من الشرح — {n_ar} تسجيلًا بالعربية و{n_en} بالإنجليزية، '
            'مستضافة على parmaga.com وتعمل بالبثّ المباشر (تحتاج اتصالًا بالإنترنت).</p></div>')
    return (
        f'<details class="pm-box" id="extra-{code}">'
        '<summary><span>شرح إضافي مبسّط بالعربية والإنجليزية</span>'
        '<span class="pm-badge">عربي + English</span>'
        + ('<span class="pm-badge" style="color:#8A5200;background:#FFF1C4;border-color:#C9961A">🔊 مع تسجيل صوتي</span>' if au else '')
        + '<span class="pm-src">المصدر: parmaga.com — م. عمرو عبدالسلام</span></summary>'
        '<div class="pm-inner">'
        f'<div class="pm-note">شرح إضافي منسوخ من درس <b>الدرس {code}</b> على موقع '
        f'<a href="{esc(url)}" target="_blank" rel="noopener">parmaga.com</a> (إعداد م. عمرو عبدالسلام)، '
        f'صفحة بصفحة — {n} صفحة. اختر اللغة التي تريدها، وافتح أي صفحة لتقرأ نصها كاملًا وتستمع إلى تسجيلها الصوتي.</div>'
        f'{player}'
        '<div class="pm-lang-btns" role="group" aria-label="اختيار لغة الشرح">'
        '<button type="button" class="active" data-lang="all">العربية + English</button>'
        '<button type="button" data-lang="ar">العربية فقط</button>'
        '<button type="button" data-lang="en">English فقط</button></div>'
        '<div class="pm-top"><button type="button" class="btn btn-ghost pm-open-all">فتح كل الصفحات</button>'
        '<button type="button" class="btn btn-ghost pm-close-all">إغلاق الكل</button></div>'
        f'<div class="pm-pages">{"".join(pages_html)}</div>'
        '</div></details>')


SVG_WAVE = ('<svg class="wave-sep" viewBox="0 0 1200 26" preserveAspectRatio="none" aria-hidden="true">'
            '<path d="M0 13 Q 50 0 100 13 T 200 13 T 300 13 T 400 13 T 500 13 T 600 13 T 700 13 T 800 13 T 900 13 T 1000 13 T 1100 13 T 1200 13" '
            'fill="none" stroke="currentColor" stroke-width="2.5"/></svg>')


def ticker_items():
    """Designer data used in the bottom marquee (moves left to right)."""
    sep = '<span class="tk-sep">✦</span>'
    phones = "".join(f'<a class="tk-phone" href="tel:{p}" dir="ltr">{p}</a><span class="tk-sep">·</span>' for p in PHONES)
    return (
        f'<span class="tk-name">{esc(TEACHER)}</span>{sep}'
        f'<span class="tk-role">{esc(ROLE)}</span>{sep}'
        f'<span>{esc(ORG)}</span>{sep}{phones}'
        f'<a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">واتساب</a>{sep}'
        f'<a href="{GITHUB}" target="_blank" rel="noopener">GitHub — mhshahe</a>{sep}'
        f'<a href="{LINKS["cv"]}" target="_blank" rel="noopener">السيرة الذاتية والبرتفوليو</a>{sep}'
        f'<a href="mailto:{EMAIL}">البريد الإلكتروني</a>{sep}'
        '<span>منصة تعليمية متكاملة لمادة البرمجة والذكاء الاصطناعي</span>'
        f'{sep}<span>شرح • صوت • معمل افتراضي • تقييم • نماذج امتحانية</span>{sep}'
    )


def learn_path_svg():
    """Learning path SVG: 7 unit nodes from right (unit 1) to left (unit 7)."""
    xs = [820, 697, 574, 451, 328, 205, 82]
    p = ['<svg class="path-svg" viewBox="0 0 900 200" role="img" aria-label="خريطة التعلم: سبع وحدات من الوحدة الأولى إلى الوحدة السابعة">'
         '<defs><linearGradient id="pg" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#0E3F73"/>'
         '<stop offset="1" stop-color="#C0501F"/></linearGradient></defs>'
         '<path d="M 82 84 H 820" stroke="url(#pg)" stroke-width="6" stroke-linecap="round" stroke-dasharray="3 15"/>'
         '<text x="820" y="30" text-anchor="middle" font-size="12" font-weight="800" fill="#B03A10">ابدأ من هنا</text>'
         '<path d="M 820 36 l 0 12 m -5 -5 l 5 6 l 5 -6" stroke="#B03A10" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>']
    for i, x in enumerate(xs):
        n = i + 1
        col = "#0E3F73" if n <= 4 else "#B03A10"
        a, b = UNIT_SHORT[n]
        p.append(
            f'<a href="units/unit{n}.html"><circle cx="{x}" cy="84" r="26" fill="{col}" stroke="#C9A227" stroke-width="3"/>'
            f'<text x="{x}" y="91" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFDF7">{n}</text>'
            f'<text x="{x}" y="132" text-anchor="middle" font-size="12.5" font-weight="800" fill="#082B4F">{a}</text>'
            f'<text x="{x}" y="148" text-anchor="middle" font-size="12.5" font-weight="800" fill="#082B4F">{b}</text></a>')
    p.append('<text x="635" y="178" text-anchor="middle" font-size="11.5" font-weight="700" fill="#3F555C">الترم الأول — الوحدات 1–4</text>')
    p.append('<text x="205" y="178" text-anchor="middle" font-size="11.5" font-weight="700" fill="#3F555C">الترم الثاني — الوحدات 5–7</text>')
    p.append('</svg>')
    return "".join(p)


def sitemap_svg():
    nodes = [("index.html", "الرئيسية", "#0E3F73"), ("lessons.html", "الدروس الـ23", "#0E3F73"),
             ("lab.html", "المعمل الافتراضي", "#1F6A40"), ("quiz.html", "التقييم التفاعلي", "#B03A10"),
             ("glossary.html", "المصطلحات", "#0E3F73"), ("cards.html", "بطاقات المراجعة", "#0E3F73"),
             ("exams.html", "النماذج الامتحانية", "#B03A10"), ("interactive.html", "العرض التفاعلي", "#0E3F73"),
             ("about.html", "عن المهندس", "#1F6A40")]
    cx, cy, rx, ry = 450, 190, 365, 128
    p = ['<svg class="sm-svg" viewBox="0 0 900 380" role="img" aria-label="خريطة الموقع: الصفحات الرئيسية موصولة بالصفحة الرئيسية">']
    coords = []
    k = len(nodes)
    for i, (href, label, col) in enumerate(nodes):
        ang = -math.pi / 2 + i * 2 * math.pi / k
        coords.append((cx + rx * math.cos(ang), cy + ry * math.sin(ang), href, label, col))
    for x, y, href, label, col in coords:
        p.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.0f}" y2="{y:.0f}" stroke="#9FB8C9" stroke-width="2.5" stroke-dasharray="5 6"/>')
    p.append(f'<circle cx="{cx}" cy="{cy}" r="50" fill="#0E3F73" stroke="#C9A227" stroke-width="4"/>')
    p.append(f'<text x="{cx}" y="{cy - 2}" text-anchor="middle" font-size="17" font-weight="800" fill="#FFFDF7">الموقع</text>')
    p.append(f'<text x="{cx}" y="{cy + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#FFD66B">خريطة الموقع</text>')
    for x, y, href, label, col in coords:
        p.append(
            f'<a href="{href}"><rect x="{x - 64:.0f}" y="{y - 21:.0f}" width="128" height="42" rx="11" fill="{col}" stroke="#FFFDF7" stroke-width="2"/>'
            f'<text x="{x:.0f}" y="{y + 5:.0f}" text-anchor="middle" font-size="13.5" font-weight="800" fill="#fff">{esc(label)}</text></a>')
    p.append('</svg>')
    return "".join(p)


class Site:
    def __init__(self):
        self.units = load_units()
        self.stats = {}
        # term label derived from unit number (1-4 = term 1, 5-7 = term 2)
        self.questions = {}
        self.pm = {}
        self.gloss_lessons = {}

    # ---------- shared layout ----------
    def head(self, title, desc, depth=0):
        base = "../" * depth
        return (
            "<!DOCTYPE html>\n<html lang=\"ar\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            f"<title>{esc(title)}</title>\n<meta name=\"description\" content=\"{esc(desc)}\">\n"
            "<meta name=\"theme-color\" content=\"#7A4E28\">\n"
            "<meta name=\"author\" content=\"" + esc(TEACHER) + "\">\n"
            "<meta property=\"og:title\" content=\"" + esc(title) + "\">\n"
            "<meta property=\"og:description\" content=\"" + esc(desc) + "\">\n"
            "<meta property=\"og:type\" content=\"website\">\n"
            "<meta property=\"og:locale\" content=\"ar_EG\">\n"
            "<link rel=\"icon\" type=\"image/svg+xml\" href=\"" + base + "assets/img/logo.svg\">\n"
            f"<link rel=\"preload\" href=\"{base}assets/fonts/cairo-arabic.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n"
            f"<link rel=\"stylesheet\" href=\"{base}assets/style.css\">\n"
            f"<link rel=\"stylesheet\" href=\"{base}assets/content.css\">\n"
            "</head>\n<body>\n")

    def header(self, depth=0, active=""):
        base = "../" * depth
        links = []
        for u in self.units:
            n = u["unit"]
            cur = ' aria-current="page"' if active == f"unit{n}" else ""
            links.append(f'<a href="{base}units/unit{n}.html"{cur}><span class="u-no">{n}</span>'
                         f'<span>الوحدة {n} — {esc(u["title"])}</span></a>')
        links.append(f'<a href="{base}lessons.html"><span class="u-no">✓</span><span>كل الدروس الـ23</span></a>')
        drop = "".join(links)
        more_items = (
            f'<a href="{base}interactive.html"><span class="u-no">▣</span><span>العرض التفاعلي والطباعة</span></a>'
            f'<a href="{base}sitemap.html"><span class="u-no">▤</span><span>خريطة الموقع</span></a>'
        )

        def cur(k):
            return ' aria-current="page"' if active == k else ""
        return (
            '<div class="read-bar" aria-hidden="true"><i></i></div>\n'
            '<a class="skip-link" href="#main">تخطَّ إلى المحتوى</a>\n'
            '<header class="site-header">\n<div class="header-inner">\n'
            f'<a class="brand" href="{base}index.html" aria-label="{esc(SITE_NAME)} — الرئيسية">'
            f'<span class="brand-mark"><img src="{base}assets/img/logo.svg" alt="" width="36" height="36"></span>'
            '<span class="brand-text"><b>البرمجة والذكاء الاصطناعي</b>'
            '<span>مع المهندس محمد محمود شاهين — تانية بكالوريا</span></span></a>\n'
            f'<button class="hc-toggle" id="hcToggle" type="button" aria-label="تبديل التباين العالي" aria-pressed="false" title="تشغيل التباين العالي">تباين</button>\n'
            '<button class="nav-toggle" id="navToggle" type="button" aria-label="فتح القائمة" aria-controls="siteNav" aria-expanded="false">'
            '<span></span><span></span><span></span></button>\n'
            '<nav class="site-nav" id="siteNav" aria-label="التنقل الرئيسي">\n<ul class="nav-list">\n'
            f'<li><a href="{base}index.html"{cur("home")}>الرئيسية</a></li>\n'
            f'<li><a href="{base}lessons.html"{cur("lessons")}>الدروس</a></li>\n'
            f'<li class="nav-drop"><button type="button" aria-haspopup="true">الوحدات <span aria-hidden="true">▾</span></button>'
            f'<div class="drop-menu">{drop}</div></li>\n'
            f'<li><a href="{base}lab.html"{cur("lab")}>المعمل</a></li>\n'
            f'<li><a href="{base}quiz.html"{cur("quiz")}>التقييم</a></li>\n'
            f'<li><a href="{base}glossary.html"{cur("glossary")}>المصطلحات</a></li>\n'
            f'<li><a href="{base}cards.html"{cur("cards")}>البطاقات</a></li>\n'
            f'<li><a href="{base}exams.html"{cur("exams")}>النماذج</a></li>\n'
            f'<li><a href="{base}about.html"{cur("about")}>عن المهندس</a></li>\n'
            f'<li class="nav-drop"><button type="button" aria-haspopup="true">المزيد <span aria-hidden="true">▾</span></button>'
            f'<div class="drop-menu">{more_items}</div></li>\n'
            '</ul>\n</nav>\n</div>\n</header>\n')

    def footer(self, depth=0):
        base = "../" * depth
        unit_links = "".join(
            f'<li><a href="{base}units/unit{u["unit"]}.html">الوحدة {u["unit"]}: {esc(u["title"])}</a></li>'
            for u in self.units)
        phones = "".join(f'<a href="tel:{p}" dir="ltr">{p}</a>' for p in PHONES)
        return (
            '<footer class="site-footer">\n<div class="container">\n<div class="footer-grid">\n'
            '<div><div class="footer-brand">'
            f'<img src="{base}assets/img/logo.svg" alt="" width="44" height="44">'
            f'<div><b>{esc(TEACHER)}</b><span>{esc(ROLE)}</span></div></div>'
            '<p class="small">موقع تعليمي ثابت يجمع منهج <b>البرمجة والذكاء الاصطناعي</b> للصف الثاني الثانوي '
            '(البكالوريا المصرية): شرح 23 درسًا في 7 وحدات، وقاموس مصطلحات، وشرح إضافي بالعربية والإنجليزية، '
            'وبطاقات مراجعة، و38 نموذجًا امتحانيًا مع عرض تفاعلي وطباعة ذكية.</p>'
            f'<img class="footer-sign" src="{base}assets/img/people/calligraphy-1.jpg" alt="توقيع المهندس محمد محمود شاهين" loading="lazy" width="300" height="224">'
            '</div>\n'
            '<div><h4>روابط سريعة</h4><ul>'
            f'<li><a href="{base}lessons.html">الدروس الـ23</a></li>'
            f'<li><a href="{base}index.html#units">الوحدات السبع</a></li>'
            f'<li><a href="{base}lab.html">المعمل الافتراضي</a></li>'
            f'<li><a href="{base}quiz.html">التقييم التفاعلي</a></li>'
            f'<li><a href="{base}glossary.html">قاموس المصطلحات</a></li>'
            f'<li><a href="{base}cards.html">بطاقات المراجعة</a></li>'
            f'<li><a href="{base}exams.html">النماذج الامتحانية</a></li>'
            f'<li><a href="{base}interactive.html">العرض التفاعلي والطباعة</a></li>'
            f'<li><a href="{base}sitemap.html">خريطة الموقع</a></li>'
            f'<li><a href="{base}about.html">عن المهندس وروابطه</a></li>'
            '</ul></div>\n'
            '<div><h4>وحدات المنهج</h4><ul>' + unit_links + '</ul></div>\n'
            '<div><h4>تواصل وروابط</h4>'
            f'<p class="small">{esc(ORG)}</p><div class="footer-contact">{phones}'
            f'<a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">واتساب</a>'
            f'<a href="mailto:{EMAIL}">البريد</a></div>'
            '<ul style="margin-top:10px">'
            f'<li><a href="{GITHUB}" target="_blank" rel="noopener">GitHub — mhshahe</a></li>'
            f'<li><a href="{LINKS["cv"]}" target="_blank" rel="noopener">السيرة الذاتية والبرتفوليو</a></li>'
            f'<li><a href="{LINKS["project"]}" target="_blank" rel="noopener">دليل المشروعات البحثية</a></li>'
            '<li><a href="https://elbakalorya.com/manhag-bermaga-tanya-bac/" target="_blank" rel="noopener">elbakalorya.com — شرح الدروس</a></li>'
            '<li><a href="https://parmaga.com/" target="_blank" rel="noopener">parmaga.com — شرح إضافي</a></li>'
            '</ul></div>\n'
            '</div>\n<div class="footer-bottom"><span>© 2026 ' + esc(SUBJECT) + ' — ' + esc(GRADE) +
            ' · إعداد ' + esc(TEACHER) + '</span>'
            '<span>ملفات ثابتة جاهزة للنشر على GitHub Pages</span></div>\n</div>\n</footer>\n'
            '<button class="back-top" id="backTop" type="button" aria-label="العودة إلى الأعلى">↑</button>\n'
            '<div class="ticker" role="region" aria-label="بيانات المصمم وروابط التواصل">'
            '<div class="ticker-track">'
            f'<div class="ticker-group">{ticker_items()}</div>'
            f'<div class="ticker-group" aria-hidden="true">{ticker_items()}</div>'
            '</div></div>\n'
            f'<script src="{base}assets/app.js"></script>\n')

    def page(self, title, desc, body, depth=0, active="", extra_scripts=""):
        return (self.head(title, desc, depth) + self.header(depth, active) + body
                + self.footer(depth) + extra_scripts + "</body>\n</html>\n")


def parse_rows(table_html):
    rows = []
    for tr in re.findall(r'(?is)<tr[^>]*>(.*?)</tr>', table_html):
        cells = re.findall(r'(?is)<td[^>]*>(.*?)</td>', tr)
        if cells:
            rows.append(cells)
    return rows


def parse_glossary():
    raw = read(os.path.join(SRC_SITE, "mostalahat-bermaga.html"))
    a = article_html(raw)
    marks = [(m.start(), int(m.group(1))) for m in re.finditer(r'<h2 id="wehda-(\d)">', a)]
    intro = a[:marks[0][0]] if marks else ""
    data = {"intro": intro, "units": {}, "total": 0, "lessons": {}}
    for i, (pos, n) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else a.find("<h2>فهرس أبجدي", pos)
        if end == -1:
            end = len(a)
        sec = a[pos:end]
        um = re.search(r'<h2 id="wehda-\d">(.*?)</h2>', sec, re.S)
        utitle = plain(um.group(1)) if um else f"الوحدة {n}"
        lessons = []
        h3s = list(re.finditer(r'(?is)<h3>(.*?)</h3>', sec))
        for j, hm in enumerate(h3s):
            head = plain(hm.group(1))
            cm = re.match(r'(\d-\d)\s*—\s*(.*?)\s*\(', head)
            if not cm:
                continue
            code, ltitle = cm.group(1), cm.group(2)
            chunk_end = h3s[j + 1].start() if j + 1 < len(h3s) else len(sec)
            chunk = sec[hm.end():chunk_end]
            tm = re.search(r'(?is)<table.*?</table>', chunk)
            terms = []
            if tm:
                for cells in parse_rows(tm.group(0)):
                    if len(cells) < 3:
                        continue
                    ar_h, en_h, mean_h = cells[0], cells[1], cells[2]
                    en = plain(en_h)
                    mean = rewrite_links(mean_h, 0)
                    ar = ar_h.replace('<strong>', '<span class="term-ar">').replace('</strong>', '</span>')
                    search = plain(ar_h) + ' ' + en + ' ' + plain(mean_h)
                    terms.append({"ar": ar.strip(), "en": en, "mean": mean.strip(), "search": search.lower()})
            if terms:
                lessons.append({"code": code, "title": ltitle, "terms": terms})
                data["lessons"][code] = len(terms)
                data["total"] += len(terms)
        data["units"][n] = {"title": utitle, "lessons": lessons}
    ex_start = intro.find('<h2>المصطلحات اللي بتتلخبط')
    extra = intro[ex_start:] if ex_start != -1 else ""
    extra = wrap_tables(extra)
    extra = rewrite_links(extra, 0)
    data["extra"] = extra
    return data


def unit_card(u, site):
    n = u["unit"]
    lessons = "".join(f'<li><span class="t-code">{esc(l["code"])}</span> {esc(l["title"])}</li>' for l in u["lessons"])
    return (
        f'<article class="card unit-card" id="unit-{n}">'
        f'<div class="u-top"><span class="u-ico">{unit_icon(n)}</span><div>'
        f'<div class="u-no">الوحدة {n} — {esc(u["chapter"])} · {esc(term_of(n))}</div>'
        f'<h3>{esc(u["title"])}</h3>'
        f'<div class="u-meta">صفحات الكتاب {esc(u["page_range"])} · {len(u["lessons"])} دروس · 4 نماذج امتحانية</div></div></div>'
        f'<p>{esc(UNIT_DESC[n])}</p>'
        f'<ul>{lessons}</ul>'
        f'<div class="u-links"><a class="pill-link" href="units/unit{n}.html">صفحة الوحدة</a>'
        f'<a class="pill-link gold" href="exams.html#unit-{n}">النماذج الامتحانية</a>'
        f'<a class="pill-link" href="quiz.html?unit={n}">تقييم الوحدة</a>'
        f'<a class="pill-link" href="lab.html#{LAB_FOR_UNIT[n]}">المعمل</a>'
        f'<a class="pill-link" href="glossary.html#unit-{n}">المصطلحات</a></div></article>')


def lesson_card(site, u, l):
    n = u["unit"]
    code = l["code"]
    q = site.questions.get(code, "")
    nt = site.gloss_lessons.get(code, 0)
    pm = site.pm.get(code)
    tags = [f'<span class="lc-tag">الوحدة {n}</span>',
            f'<span class="lc-tag gold">صفحات {esc(l["book_pages"])}</span>']
    if nt:
        tags.append(f'<span class="lc-tag">{nt} مصطلحًا</span>')
    if pm:
        tags.append(f'<span class="lc-tag pm">شرح EN/AR · {len(pm["pages"])} صفحة</span>')
        if pm.get("audio"):
            tags.append('<span class="lc-tag pm">🔊 تسجيل صوتي</span>')
    search = f"{code} {l['title']} {q} الوحدة {n} {u['title']} {term_of(n)}"
    tools = (
        '<div class="lesson-tools">'
        f'<a class="lt-quiz" href="quiz.html?lesson={code}">اختبر نفسك</a>'
        f'<a href="exams.html#unit-{n}">نماذج الوحدة</a>'
        f'<a href="cards.html">بطاقات المراجعة</a>'
        f'<a href="glossary.html#lesson-{code}">المصطلحات</a>'
        f'<a href="lab.html#{LAB_FOR_UNIT[n]}">المعمل</a>'
        '</div>')
    return (
        '<li class="lesson-item">'
        f'<a class="lesson-card" href="units/unit{n}.html#lesson-{code}" data-unit="{n}" '
        f'data-search="{esc(search)}">'
        f'<span class="lc-preview" aria-hidden="true"><span class="lc-code">{esc(code)}</span><span class="lc-lines"></span></span>'
        f'<span class="lc-body"><span class="lc-title">{esc(l["title"])}</span>'
        + (f'<span class="lc-q">{esc(q)}</span>' if q else '')
        + f'<span class="lc-meta">{"".join(tags)}</span></span></a>'
        + tools + '</li>')


def curriculum_blocks(site):
    """All units and lessons as parmaga-style cards, grouped by term."""
    out = []
    for term, label, nums in (("1", "الترم الأول", (1, 2, 3, 4)), ("2", "الترم الثاني", (5, 6, 7))):
        out.append(f'<h2 class="term-title" id="term-{term}">{label}</h2>')
        if term == "2":
            out.append('<p class="term-note">دروس الترم الثاني مشروحة كاملة من كتاب الوزارة — اضغط أي درس لفتح شرحه.</p>')
        for n in nums:
            u = next(x for x in site.units if x["unit"] == n)
            cards = "".join(lesson_card(site, u, l) for l in u["lessons"])
            out.append(
                f'<section class="unit-block" data-term="{term}">'
                f'<div class="unit-head-row"><span class="uh-label">الوحدة {n}:</span>'
                f'<h3>{esc(u["title"])}</h3>'
                f'<a class="pill-link" href="units/unit{n}.html">صفحة الوحدة والفهرس ↗</a></div>'
                f'<ul class="lesson-grid">{cards}</ul></section>')
    return "".join(out)


def build_home(site, g):
    st = site.stats
    units = site.units
    cards = "".join(unit_card(u, site) for u in units)
    feat = [
        ("book", "شرح كل درس", "23 درسًا كاملة: أهداف الدرس، شرح مبسّط لكل قسم، جداول مقارنة، وحل أسئلة الكتاب."),
        ("spark", "شرح إضافي بالعربية والإنجليزية", f"نصوص {st['extra_pages']} صفحة من الشرح المبسّط للترم الأول، عربية وإنجليزية صفحة بصفحة، مع إمكانية اختيار اللغة."),
        ("audio", "تسجيل صوتي لكل صفحة", f"{st['audio_files']} تسجيلًا صوتيًا بالعربية والإنجليزية للشرح الإضافي — استمع وأنت تتابع النص، صفحة بصفحة."),
        ("lab", "معمل افتراضي", "5 تجارب تفاعلية: التشفير، رحلة الويب، تجربة المستخدم، البيانات، وتدريب مصنّف تعلّم الآلة بنفسك."),
        ("quiz", "تقييم تفاعلي ونتيجة على واتساب", "أسئلة من نماذج المنهج بتصحيح فوري ومراجعة، وترسل نتيجتك باسمك ومدرستك إلى المهندس على واتساب."),
        ("map", "خريطة الموقع", "خريطة تفاعلية لكل صفحات الموقع والدروس والنماذج حتى تصل لما تريده بنقرة واحدة."),
        ("glossary", "قاموس المصطلحات", f"{st['terms']} مصطلحًا بالعربية والإنجليزية مع المعنى والفرق بين المصطلحات المتشابهة، وبحث فوري."),
        ("cards", "بطاقات مراجعة", "اقلب البطاقة لترى المعنى، وبدّل بين الوحدات، وراجع بطريقة عشوائية — مراجعة سريعة قبل الامتحان."),
        ("exam", "نماذج امتحانية", "28 نموذجًا للوحدات (50 درجة) و10 نماذج شاملة (100 درجة) بمفاتيح تفسيرية وإجابات نموذجية."),
        ("print", "عرض تفاعلي وطباعة ذكية", "الإجابة مخفية خلف زر «إظهار الإجابة»، والطباعة توزّع المحتوى تلقائيًا على أقل عدد من أوراق A4."),
    ]
    feat_html = "".join(
        f'<article class="card feature-card"><span class="f-ico">{ico(k)}</span><h3>{esc(t)}</h3><p>{esc(d)}</p></article>'
        for k, t, d in feat)
    teacher_bits = "، ".join(PHONES)
    promo_audio = st.get("audio_files", 0)
    promo_links = "".join(
        f'<a href="{esc(u)}" target="_blank" rel="noopener">{ico("link")} {esc(t)}</a>'
        for t, u in [
            ("GitHub — mhshahe", GITHUB),
            ("السيرة الذاتية والبرتفوليو", LINKS["cv"]),
            ("الخطاب التنفيذي", LINKS["cover"]),
            ("دليل المشروعات البحثية", LINKS["project"]),
            ("اختبارات الوحدات التفاعلية", LINKS["unit1"]),
            ("كتاب C++ الشامل", LINKS["cpp"]),
        ])
    lab_cards = "".join(
        f'<a class="card feature-card lab-mini" href="lab.html#{lab_id}"><span class="f-ico">{ico(k)}</span>'
        f'<h3>{esc(t)}</h3><p>{esc(d)}</p><span class="lc-tag gold">{esc(ul)}</span></a>'
        for lab_id, t, d, ul, k in LABS)
    photo_strip = "".join(
        f'<figure><img src="{src}" alt="{esc(alt)}" loading="lazy" width="640" height="480"><figcaption>{esc(cap)}</figcaption></figure>'
        for src, alt, cap in [
            ("assets/img/people/shahin-portrait-3.jpg", "المهندس محمد محمود شاهين — صورة شخصية", "المهندس محمد محمود شاهين"),
            ("assets/img/people/calligraphy-1.jpg", "توقيع المهندس محمد محمود شاهين", "توقيع المهندس"),
            ("assets/img/people/calligraphy-2.jpg", "من أعمال الخط العربي للمهندس محمد محمود شاهين", "لمسة فنية"),
            ("assets/img/people/shahin-full.webp", "المهندس محمد محمود شاهين — صورة رسمية", "صورة رسمية"),
        ])
    body = f'''<main id="main" class="memo ruled">
<section class="hero">
<div class="hero-grid">
<div>
<span class="eyebrow">منهج الصف الثاني الثانوي — البكالوريا المصرية</span>
<h1>تعلّم <span class="mk-word">البرمجة والذكاء الاصطناعي</span> بالفهم، لا بالحفظ</h1>
<p class="lead">شرح كامل لمنهج <b>البرمجة والذكاء الاصطناعي</b> للصف الثاني الثانوي (البكالوريا المصرية): 7 وحدات و23 درسًا، مع قاموس مصطلحات، وشرح إضافي بالعربية والإنجليزية، ونماذج امتحانية بعرض تفاعلي وطباعة ذكية — إعداد <b>{esc(TEACHER)}</b>.</p>
<div class="hero-cta btn-row"><a class="btn btn-wa" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("chat")} تواصل على واتساب</a><a class="btn btn-gold" href="lessons.html">ابدأ بالدروس الـ23</a><a class="btn btn-navy" href="quiz.html">{ico("quiz")} اختبر نفسك</a><a class="btn btn-ghost" href="lab.html">{ico("lab")} المعمل الافتراضي</a></div>
<div class="hero-stats"><span><b>7</b> وحدات</span><span><b>23</b> درسًا</span><span><b>{st['terms']}</b> مصطلحًا</span><span><b>{st['extra_pages']}</b> صفحة شرح إضافي</span><span><b>{st['audio_files']}</b> تسجيلًا صوتيًا</span><span><b>38</b> نموذجًا امتحانيًا</span></div>
</div>
<div class="hero-art">
<span class="photo-tag">بالفهم… خطوة بخطوة</span>
<figure class="photo-frame"><img src="assets/img/people/shahin-full.webp" alt="المهندس محمد محمود شاهين — خبير البرمجة والذكاء الاصطناعي" width="1760" height="2432" fetchpriority="high"><figcaption><b>{esc(TEACHER)}</b><span>{esc(ROLE)} · {esc(ORG)}</span></figcaption></figure>
<span class="photo-tag-2">+25 سنة خبرة في نظم المعلومات</span>
</div>
</div>
</section>

{SVG_WAVE}
<section class="promo-band" id="promo" aria-label="دعوة المصمم وروابطه">
<div class="promo-grid">
<figure class="promo-photo"><img src="assets/img/people/shahin-portrait-3.jpg" alt="المهندس محمد محمود شاهين — خبير البرمجة والذكاء الاصطناعي" width="1760" height="2432" loading="lazy"><figcaption>{esc(TEACHER)}</figcaption></figure>
<div>
<span class="eyebrow">منصة تعليمية متكاملة بإشراف خبير</span>
<h2>تعلّم على يد <span>{esc(TEACHER)}</span> — {esc(ROLE)}</h2>
<p>خبرة تتجاوز 25 عامًا في نظم المعلومات وهندسة البرمجيات والذكاء الاصطناعي، وقيادة مشاريع التحول الرقمي في مصر والخليج. هذه المنصة تجمع المنهج كلمة بكلمة: شرح كامل، و{promo_audio} تسجيلًا صوتيًا، ومعملًا افتراضيًا، وتقييمًا تفاعليًا يرسل نتيجتك مباشرة إلى المهندس على واتساب.</p>
<ul class="promo-list"><li>{esc(ORG)}</li><li>PMP · ITIL · CCNA · OCP</li><li>+25 سنة خبرة</li><li>مؤلف كتاب C++ الشامل</li></ul>
<div class="promo-links">{promo_links}</div>
<div class="btn-row" style="margin-top:12px"><a class="btn btn-gold" href="about.html">{ico("user")} تعرّف على المهندس</a><a class="btn btn-ghost" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("chat")} تواصل على واتساب</a><a class="btn btn-ghost" href="quiz.html">{ico("quiz")} اختبر نفسك وأرسل النتيجة</a></div>
</div>
</div>
</section>
{SVG_WAVE}

<section class="section" id="units">
<div class="section-head"><span class="eyebrow on-light">الوحدات</span><h2>وحدات المنهج السبع</h2><p>اختر وحدة تبدأ بها: صفحة مستقلة لكل وحدة فيها شرح دروسها كاملًا، وروابط مباشرة لنماذجها الامتحانية ومصطلحاتها.</p></div>
<div class="grid grid-3">{cards}</div>
</section>

<section class="section alt" id="lessons">
<div class="section-head"><span class="eyebrow on-light">المنهج والدروس</span><h2>الدروس الـ23 — اختر درسك</h2><p>كل درس يظهر بعنوانه والسؤال الذي يجيب عنه ومصادره. الدرس المنشور يظهر برابط مباشر إلى شرحه الكامل. <a href="lessons.html">افتح صفحة الدروس مع البحث والتصفية ↗</a></p></div>
<div class="path-wrap">{learn_path_svg()}</div>
{curriculum_blocks(site)}
</section>

<section class="section" id="features">
<div class="section-head"><span class="eyebrow on-light">ماذا يقدّم الموقع؟</span><h2>مصادر ومواد دراسية متكاملة</h2><p>كل ما تحتاجه للمذاكرة والمراجعة والتدريب على شكل الامتحان — شرح، وصوت، ومعمل افتراضي، وتقييم تفاعلي، في منصة واحدة.</p></div>
<div class="grid grid-3">{feat_html}</div>
</section>

<section class="section alt" id="lab">
<div class="section-head"><span class="eyebrow on-light">المعمل الافتراضي</span><h2>تعلّم بالتجربة — 5 تجارب تفاعلية</h2><p>لا تحفظ الفكرة فقط: جرّبها بيدك. شفّر رسالة، وتتبّع رحلة طلب الويب، وقارن تصميمين، وحلّل بيانات ورسمًا بيانيًا، ودرّب مصنّفًا خطيًا يرسم حدّ القرار بنفسه. كل تجربة مرتبطة بوحدات المنهج.</p></div>
<div class="grid grid-3">{lab_cards}</div>
<div class="btn-row" style="margin-top:14px"><a class="btn btn-navy" href="lab.html">{ico("lab")} افتح المعمل الافتراضي كاملًا</a><a class="btn btn-ghost" href="sitemap.html">{ico("map")} خريطة الموقع</a></div>
</section>

<section class="section" id="quiz">
<div class="section-head"><span class="eyebrow on-light">التقييم التفاعلي</span><h2>اختبر نفسك… وأرسل نتيجتك للمهندس على واتساب</h2><p>أسئلة اختيار من متعدد وصح/خطأ وأكمل الفراغ من نماذج المنهج، بتصحيح فوري وشرح لكل إجابة. اختر الوحدة أو الدرس، ثم اكتب بياناتك وأرسل النتيجة بضغطة واحدة.</p></div>
<div class="quiz-side-card"><img src="assets/img/people/shahin-portrait-2.jpg" alt="المهندس محمد محمود شاهين" width="864" height="1184" loading="lazy"><p><b>كيف يعمل؟</b> أجب عن الأسئلة وشاهد درجتك ووقتُك ومراجعة إجاباتك، ثم اضغط «إرسال النتيجة على واتساب» لتصل إلى المهندس <b>محمد محمود شاهين</b> باسمك ومدرستك ونتيجتك. المعلم يتابع تقدّم طلابه أولًا بأول.</p></div>
<div class="btn-row" style="margin-top:12px"><a class="btn btn-wa" href="quiz.html">{ico("quiz")} ابدأ التقييم الآن</a><a class="btn btn-gold" href="quiz.html?scope=all">تقييم شامل للمنهج</a><a class="btn btn-ghost" href="exams.html">النماذج الامتحانية الكاملة</a></div>
</section>

<section class="section alt" id="curriculum">
<div class="section-head"><span class="eyebrow on-light">المنهج في سطور</span><h2>توزيع الوحدات والدروس</h2><p>الترم الأول: الوحدات 1–4 (الجزء الأول من كتاب الوزارة). الترم الثاني: الوحدات 5–7 (الجزء الثاني). أرقام الصفحات كما وردت في المصادر المحلية.</p></div>
<div class="table-wrap"><table><thead><tr><th>الوحدة</th><th>العنوان</th><th>الفصل</th><th>صفحات الكتاب</th><th>عدد الدروس</th><th>المصطلحات</th></tr></thead><tbody>
{"".join(f'<tr><td><a href="units/unit{u["unit"]}.html"><b>الوحدة {u["unit"]}</b></a></td><td>{esc(u["title"])}</td><td>{esc(u["chapter"])}</td><td dir="ltr" style="text-align:center">{esc(u["page_range"])}</td><td>{len(u["lessons"])}</td><td>{sum(g["lessons"].get(l["code"], 0) for l in u["lessons"])}</td></tr>' for u in units)}
</tbody></table></div>
</section>

<section class="section" id="teacher">
<div class="about-top">
<figure class="about-photo"><img src="assets/img/people/shahin-portrait.webp" alt="صورة المهندس محمد محمود شاهين" width="741" height="1024" loading="lazy"><figcaption><b>{esc(TEACHER)}</b><span>{esc(ROLE)}</span></figcaption></figure>
<div>
<span class="eyebrow on-light">إعداد وتصميم</span>
<h2>المهندس محمد محمود شاهين</h2>
<p class="about-role">{esc(ROLE)}</p>
<p class="about-org">{esc(ORG)}</p>
<p>خبرة تمتد أكثر من 25 عامًا في نظم المعلومات وهندسة البرمجيات والذكاء الاصطناعي، وقيادة مشاريع التحول الرقمي في مصر ودول الخليج. هذا الموقع يجمع منهج مادة البرمجة والذكاء الاصطناعي للصف الثاني الثانوي في مكان واحد: الشرح، والمصطلحات، والمراجعة، والنماذج الامتحانية.</p>
<div class="about-contact">{phones_html()}<a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">واتساب</a><a href="mailto:{EMAIL}">البريد</a></div>
<div class="btn-row"><a class="btn btn-navy" href="about.html">عن المهندس وروابطه</a><a class="btn btn-ghost" href="{GITHUB}" target="_blank" rel="noopener">GitHub</a><a class="btn btn-ghost" href="{LINKS["cv"]}" target="_blank" rel="noopener">السيرة الذاتية</a><a class="btn btn-ghost" href="{LINKS["project"]}" target="_blank" rel="noopener">دليل المشروعات</a></div>
</div>
</div>
<div class="photo-strip">{photo_strip}</div>
<img class="footer-sign" style="margin-top:12px" src="assets/img/people/calligraphy-2.jpg" alt="توقيع المهندس محمد محمود شاهين" loading="lazy" width="512" height="382">
</section>

<section class="section alt" id="sources">
<div class="section-head"><span class="eyebrow on-light">المصادر</span><h2>مبني على كتاب الوزارة والمصادر المذكورة</h2></div>
<div class="grid grid-3">
<div class="card"><h3>المصدر الرسمي</h3><p>كتاب وزارة التربية والتعليم «البرمجة والذكاء الاصطناعي» للصف الثاني الثانوي (البكالوريا المصرية) — الجزءان الأول والثاني بالنسختين العربية والإنجليزية.</p></div>
<div class="card"><h3>شرح الدروس والمصطلحات</h3><p>صفحات شرح الدروس وبنوك أسئلة الاختيار من متعدد وقاموس المصطلحات من <a href="https://elbakalorya.com/manhag-bermaga-tanya-bac/" target="_blank" rel="noopener">elbakalorya.com</a>، منسوخة نصًا داخل الموقع مع الإشارة إلى رابط كل درس.</p></div>
<div class="card"><h3>شرح إضافي ثنائي اللغة + تسجيل صوتي</h3><p>نصوص الشرح المبسّط (عربي + English) لـ14 درسًا من الترم الأول من <a href="https://parmaga.com/" target="_blank" rel="noopener">parmaga.com</a> (إعداد م. عمرو عبدالسلام)، صفحة بصفحة مع نسبة الشرح لصاحبه، ومع كل صفحة تسجيلها الصوتي بالعربية والإنجليزية يعمل بالبثّ المباشر.</p></div>
</div>
</section>

<section class="section tight">
<div class="cta-band"><div><h2>جاهز للتدريب على الامتحان؟</h2><p>38 نموذجًا بين يديك: مفاتيح تفسيرية، سلالم تصحيح، وإجابات نموذجية للمقالي ودراسة الحالة.</p></div><div class="btn-row"><a class="btn btn-gold" href="exams.html">النماذج الامتحانية</a><a class="btn btn-ghost" href="interactive.html">افتح العرض التفاعلي</a></div></div>
</section>
</main>'''
    desc = (f"منهج البرمجة والذكاء الاصطناعي للصف الثاني الثانوي (البكالوريا المصرية): 7 وحدات و23 درسًا "
            f"و{g['total']} مصطلحًا و38 نموذجًا امتحانيًا مع عرض تفاعلي وطباعة. إعداد {TEACHER}.")
    return site.page(f"{SITE_NAME} — {SUBJECT} — {GRADE}", desc, body, 0, "home")


def phones_html():
    return "".join(f'<a class="phone" href="tel:{p}" dir="ltr">{ico("phone")} {p}</a>' for p in PHONES)


def build_lessons(site, g):
    chips = '<button type="button" class="active" data-unit="all">كل الوحدات</button>' + "".join(
        f'<button type="button" data-unit="{n}">الوحدة {n}</button>' for n in range(1, 8))
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>الدروس</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("book")}</span><div>
<h1>الدروس الـ23</h1>
<p>كل دروس منهج البرمجة والذكاء الاصطناعي للصف الثاني الثانوي (البكالوريا المصرية) في مكان واحد. ابحث بالعنوان أو رقم الدرس، أو صفِّ النتائج حسب الوحدة. الدروس التي تحمل شارة «شرح EN/AR» لها شرح إضافي مبسّط بالعربية والإنجليزية.</p>
<div class="chips"><span class="chip"><b>7</b> وحدات</span><span class="chip"><b>23</b> درسًا</span><span class="chip"><b>14</b> درسًا بشرح إضافي EN/AR</span><span class="chip"><b>{g["total"]}</b> مصطلحًا</span><span class="chip">🔊 تسجيل صوتي لكل صفحة</span></div>
<div class="quick-tools"><a class="pill-link gold" href="quiz.html">{ico("quiz")} تقييم تفاعلي</a><a class="pill-link" href="lab.html">{ico("lab")} المعمل الافتراضي</a><a class="pill-link" href="sitemap.html">{ico("map")} خريطة الموقع</a></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="section-lead-photo"><img src="assets/img/people/shahin-portrait-2.jpg" alt="المهندس محمد محمود شاهين" width="864" height="1184" loading="lazy"><p><b>إعداد {esc(TEACHER)} — {esc(ROLE)}.</b> كل درس فيه شرحه الكامل من كتاب الوزارة، ومصطلحاته، وشرح إضافي بالعربية والإنجليزية مع تسجيل صوتي لكل صفحة، وروابط مباشرة لنماذج الوحدة وتقييم الدرس ومعمله الافتراضي.</p></div>
<div class="lessons-filter">
<div class="lessons-search">{ico("search")}<input type="search" id="lessonSearch" placeholder="ابحث باسم الدرس أو رقمه… مثال: التشفير، 2-1، الشبكات العصبية" aria-label="بحث في الدروس" autocomplete="off"></div>
<div class="filter-chips" id="lessonChips">{chips}</div>
<div class="filter-info"><span id="lessonsInfo">عرض 23 من 23 درسًا</span><span>اضغط أي درس لفتح شرحه الكامل ومصطلحاته والشرح الإضافي.</span></div>
</div>
<div id="lessonsList">{curriculum_blocks(site)}</div>
<div class="lessons-no" id="lessonsNo">لا توجد دروس مطابقة لبحثك. جرّب كلمة أقصر أو اختر «كل الوحدات».</div>
</div>
</section>
</main>'''
    return site.page(f"الدروس الـ23 — {SUBJECT} — {GRADE}",
                     "كل دروس منهج البرمجة والذكاء الاصطناعي للصف الثاني الثانوي (البكالوريا المصرية) الـ23 مع البحث والتصفية حسب الوحدة وروابط الشرح الكامل.",
                     body, 0, "lessons")


def build_unit(site, u, g):
    n = u["unit"]
    lessons = u["lessons"]
    terms_n = sum(g["lessons"].get(l["code"], 0) for l in lessons)
    toc = "".join(
        f'<li><a href="#lesson-{l["code"]}"><span class="t-code">{esc(l["code"])}</span><span>{esc(l["title"])}'
        f'<span class="t-sub">صفحات {esc(l["book_pages"])} · {g["lessons"].get(l["code"], 0)} مصطلحًا</span></span></a></li>'
        for l in lessons)
    side = (
        '<aside class="side"><div class="side-box">'
        '<div class="side-progress" id="sideProgress"><div class="sp-bar"><i></i></div>'
        f'<span class="sp-text">أنجزتَ <b>0</b> من {len(lessons)} دروس</span></div>'
        f'<h2>{ico("book")} دروس الوحدة</h2><ul class="toc">{toc}</ul>'
        '<div class="side-links">'
        f'<a href="../quiz.html?unit={n}">{ico("quiz")} تقييم تفاعلي للوحدة <span>{ico("arrow")}</span></a>'
        f'<a href="../lab.html#{LAB_FOR_UNIT[n]}">{ico("lab")} المعمل الافتراضي <span>{ico("arrow")}</span></a>'
        f'<a href="../exams/units/unit{n}_student.html">كراسة الطالب <span>{ico("arrow")}</span></a>'
        f'<a href="../exams/units/unit{n}_teacher.html">دليل المعلم والمفاتيح <span>{ico("arrow")}</span></a>'
        f'<a href="../glossary.html#unit-{n}">مصطلحات الوحدة ({terms_n}) <span>{ico("arrow")}</span></a>'
        f'<a href="../cards.html#unit-select">بطاقات مراجعة الوحدة <span>{ico("arrow")}</span></a>'
        f'<a href="../interactive.html#unit{n}">الوحدة في العرض التفاعلي <span>{ico("arrow")}</span></a>'
        '</div></div></aside>')

    parts = []
    for l in lessons:
        code = l["code"]
        raw = read(os.path.join(SRC_SITE, f"dars-bermaga-{code}.html"))
        content = clean_lesson(raw, depth=1)
        q = site.questions.get(code, "")
        pm = site.pm.get(code)
        if pm:
            extra = pm_box(code, pm)
        else:
            extra = ('<div class="term2-note">الشرح الإضافي المبسّط بالعربية والإنجليزية غير متاح لهذا الدرس حاليًا؛ '
                     'الشرح الكامل أعلاه منسوخ من مصدر الشرح الأساسي، والمصطلحات متاحة في القاموس.</div>')
        parts.append(
            f'<section class="lesson" id="lesson-{code}" data-lesson="{code}">'
            f'<header class="lesson-head">'
            f'<span class="l-code">{esc(code)}</span>'
            f'<h2>{esc(l["title"])}</h2>'
            f'<button type="button" class="mark-btn" data-lesson="{code}" aria-pressed="false">'
            '<span class="mb-txt">علّمتُه كمذاكَر</span></button>'
            + (f'<p class="lesson-q">{esc(q)}</p>' if q else '')
            + f'<span class="l-meta">كتاب الوزارة: صفحات {esc(l["book_pages"])} · {esc(u["chapter"])}</span>'
            f'<a class="l-src" href="{esc(l["site_url"])}" target="_blank" rel="noopener">المصدر الأصلي ↗</a>'
            '<div class="lesson-actions">'
            f'<a class="pill-link gold" href="../quiz.html?lesson={code}">{ico("quiz")} اختبر نفسك في الدرس</a>'
            f'<a class="pill-link" href="../exams.html#unit-{n}">نماذج الوحدة {n}</a>'
            f'<a class="pill-link" href="../interactive.html#unit{n}">العرض التفاعلي</a>'
            f'<a class="pill-link" href="../cards.html">بطاقات المراجعة</a>'
            f'<a class="pill-link" href="../glossary.html#lesson-{code}">مصطلحات الدرس</a>'
            f'<a class="pill-link" href="../lab.html#{LAB_FOR_UNIT[n]}">{ico("lab")} المعمل الافتراضي</a>'
            '</div></header>'
            f'<div class="lesson-body">{content}</div>'
            f'{extra}'
            f'<footer class="lesson-foot"><span class="src-note">شرح منسوخ من المصدر المحلي بتاريخ {esc(l.get("site_date", ""))}</span>'
            f'<span><a class="pill-link" href="../glossary.html#lesson-{code}">مصطلحات الدرس ({g["lessons"].get(code, 0)})</a> '
            f'<a class="pill-link gold" href="../exams.html#unit-{n}">نماذج الوحدة</a></span></footer></section>')

    prev_u = next((x for x in site.units if x["unit"] == n - 1), None)
    next_u = next((x for x in site.units if x["unit"] == n + 1), None)
    nav_cards = []
    if prev_u:
        nav_cards.append(f'<a class="card" href="unit{n-1}.html"><div class="u-no">الوحدة السابقة</div><h3>الوحدة {n-1}: {esc(prev_u["title"])}</h3></a>')
    if next_u:
        nav_cards.append(f'<a class="card" href="unit{n+1}.html"><div class="u-no">الوحدة التالية</div><h3>الوحدة {n+1}: {esc(next_u["title"])}</h3></a>')
    nav_html = f'<div class="grid grid-2" style="margin-top:22px">{"".join(nav_cards)}</div>' if nav_cards else ""

    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="../index.html">الرئيسية</a><span>/</span><a href="../lessons.html">الدروس</a><span>/</span><span>الوحدة {n}</span></nav>
<div class="phero-row"><span class="phero-icon">{unit_icon(n)}</span><div>
<h1>الوحدة {n}: {esc(u["title"])}</h1>
<p>{esc(u["chapter"])} — {esc(u["term"])} · كتاب الوزارة: صفحات {esc(u["page_range"])}</p>
<div class="chips"><span class="chip">{len(lessons)} دروس</span><span class="chip">{terms_n} مصطلحًا</span><span class="chip">4 نماذج (A–D) — 50 درجة</span><span class="chip">10 نماذج شاملة للترمين</span></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container"><div class="layout">{side}<div class="content">{"".join(parts)}{nav_html}
<div class="cta-band" style="margin-top:26px"><div><h2>اختبر نفسك في الوحدة {n}</h2><p>4 نماذج امتحانية كاملة (A، B، C، D) مع مفاتيح تفسيرية وسلالم تصحيح، أو تصفّحها في العرض التفاعلي.</p></div><div class="btn-row"><a class="btn btn-gold" href="../exams.html#unit-{n}">نماذج الوحدة</a><a class="btn btn-ghost" href="../interactive.html#unit{n}">العرض التفاعلي</a></div></div>
</div></div>
</div>
</section>
</main>'''
    title = f"الوحدة {n}: {u['title']} — {SUBJECT}"
    desc = (f"شرح دروس الوحدة {n} ({u['title']}) في مادة البرمجة والذكاء الاصطناعي للصف الثاني الثانوي: "
            f"{len(lessons)} دروس مع المصطلحات وحل أسئلة الكتاب والشرح الإضافي وروابط النماذج الامتحانية.")
    return site.page(title, desc, body, 1, f"unit{n}")


def build_glossary(site, g):
    chips = '<button type="button" class="active" data-unit="all">كل الوحدات</button>' + "".join(
        f'<button type="button" data-unit="{n}">الوحدة {n}</button>' for n in range(1, 8))
    units_html = []
    for n in range(1, 8):
        gu = g["units"][n]
        lessons_html = []
        for l in gu["lessons"]:
            rows = []
            for t in l["terms"]:
                rows.append(
                    f'<tr class="term-row" data-unit="{n}" data-search="{esc(t["search"])}">'
                    f'<td>{t["ar"]}</td><td><span class="term-en">{esc(t["en"])}</span></td><td>{t["mean"]}</td></tr>')
            lessons_html.append(
                f'<div class="gloss-lesson" id="lesson-{l["code"]}"><h3><span class="t-code">{esc(l["code"])}</span> {esc(l["title"])}'
                f'<span class="count">{len(l["terms"])} مصطلحًا</span></h3>'
                '<div class="table-wrap"><table><thead><tr><th>المصطلح</th><th>English</th><th>المعنى</th></tr></thead><tbody>'
                + "".join(rows) + '</tbody></table></div></div>')
        units_html.append(
            f'<section class="gloss-unit" id="unit-{n}"><h2><span class="u-badge">{n}</span> {esc(gu["title"])}</h2>'
            + "".join(lessons_html) + '</section>')
    extra = f'<details class="card extra-box"><summary>مقارنات سريعة: مصطلحات تتلخبط والفرق بينها في سطر</summary><div class="extra-body">{g["extra"]}</div></details>' if g.get("extra") else ""
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>المصطلحات</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("glossary")}</span><div>
<h1>قاموس المصطلحات</h1>
<p>{g["total"]} مصطلحًا بالعربية والإنجليزية مع الشرح المبسط، موزعة على الوحدات السبع ودروسها الـ23. ابحث عن أي مصطلح أو صفِّ النتائج حسب الوحدة، أو راجعها ببطاقات المراجعة.</p>
<div class="chips"><span class="chip">7 وحدات</span><span class="chip">23 درسًا</span><span class="chip">{g["total"]} مصطلحًا</span><span class="chip">عربي ↔ إنجليزي</span><a class="pill-link gold" href="cards.html">بطاقات المراجعة</a></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="filter-bar">
<div class="search-wrap">{ico("search")}<input type="search" id="termSearch" placeholder="ابحث بالعربية أو الإنجليزية… مثال: العينة، overfitting، Encryption" aria-label="بحث في المصطلحات" autocomplete="off"></div>
<div class="filter-chips" id="unitChips">{chips}</div>
<div class="filter-info"><span id="filterInfo">عرض {g["total"]} من {g["total"]} مصطلحًا</span><span>ابحث بالعربية أو الإنجليزية، أو صفِّ النتائج حسب الوحدة.</span></div>
</div>
{extra}
<div id="glossaryList">{"".join(units_html)}</div>
<div class="no-results" id="noResults">لا توجد مصطلحات مطابقة لبحثك. جرّب كلمة أقصر أو اختر «كل الوحدات».</div>
</div>
</section>
</main>'''
    return site.page(f"قاموس مصطلحات {SUBJECT} — {g['total']} مصطلحًا",
                     f"قاموس مصطلحات البرمجة والذكاء الاصطناعي للصف الثاني الثانوي: {g['total']} مصطلحًا عربيًا وإنجليزيًا مع المعنى والفرق بين المصطلحات المتشابهة.",
                     body, 0, "glossary")


def build_cards(site, g):
    terms = []
    for n in range(1, 8):
        for l in g["units"][n]["lessons"]:
            for t in l["terms"]:
                terms.append({"u": n, "c": l["code"], "a": plain(t["ar"]), "e": t["en"], "m": t["mean"]})
    data = json.dumps(terms, ensure_ascii=False).replace("</", "<\\/")
    opts = "".join(f'<option value="{n}">الوحدة {n}: {esc(g["units"][n]["title"])}</option>' for n in range(1, 8))
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>بطاقات المراجعة</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("cards")}</span><div>
<h1>بطاقات المراجعة</h1>
<p>راجع المصطلحات بطريقة البطاقات: يظهر المصطلح بالعربية والإنجليزية، اضغط البطاقة لتقلبها وترى المعنى. اختر وحدة معينة أو راجع كل الوحدات، ورتّب البطاقات عشوائيًا قبل الامتحان.</p>
<div class="chips"><span class="chip">{g["total"]} بطاقة</span><span class="chip">7 وحدات</span><span class="chip">اضغط البطاقة للقلب</span><a class="pill-link" href="glossary.html">افتح القاموس الكامل</a><a class="pill-link gold" href="quiz.html">{ico("quiz")} اختبر نفسك بعد المراجعة</a></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="fc-picked"><label for="fcUnit"><b>مصدر البطاقات:</b></label><select id="fcUnit"><option value="all">كل الوحدات ({g["total"]} بطاقة)</option>{opts}</select></div>
<div class="fc-stage">
<button type="button" class="fc-card" id="fcCard" aria-label="بطاقة مراجعة — اضغط لقلبها">
<span class="fc-inner">
<span class="fc-face front"><span class="fc-kicker" id="fcKick"></span><span class="fc-term" id="fcTerm"></span><span class="fc-en" id="fcEn"></span><span class="fc-hint">اضغط على البطاقة لرؤية المعنى ↻</span></span>
<span class="fc-face back"><span class="fc-kicker">المعنى</span><span class="fc-mean" id="fcMean"></span><span class="fc-hint">اضغط مرة أخرى للعودة إلى المصطلح ↻</span></span>
</span>
</button>
<div class="fc-progress"><i></i></div>
<div class="fc-count" id="fcCount"></div>
<div class="fc-bar"><button type="button" class="btn btn-ghost" id="fcPrev">→ السابقة</button><button type="button" class="btn btn-green" id="fcFlip">اقلب البطاقة</button><button type="button" class="btn btn-ghost" id="fcNext">التالية ←</button><button type="button" class="btn btn-gold" id="fcShuffle">ترتيب عشوائي</button></div>
<p class="small" style="text-align:center;margin:0">اختصارات لوحة المفاتيح: السهم الأيسر للتالية، الأيمن للسابقة، ومسافة لقلب البطاقة.</p>
</div>
</div>
</section>
</main>
<script type="application/json" id="fcData">{data}</script>'''
    return site.page(f"بطاقات المراجعة — مصطلحات {SUBJECT}",
                     f"بطاقات مراجعة تفاعلية لمصطلحات البرمجة والذكاء الاصطناعي للصف الثاني الثانوي: {g['total']} بطاقة بالعربية والإنجليزية مع المعنى، مع تصفية حسب الوحدة.",
                     body, 0, "cards")


def load_reports():
    info = {"forms": 28, "comp_forms": 10, "items": 1478, "unit_items": 1008, "comp_items": 470}
    try:
        rep = json.load(open(os.path.join(OUT, "qa_report.json"), encoding="utf-8"))
        crep = json.load(open(os.path.join(OUT, "qa_comp_report.json"), encoding="utf-8"))
        info["forms"] = rep["global"]["forms"]
        info["unit_items"] = rep["global"]["items_total"]
        info["comp_forms"] = len(crep.get("forms", [])) or 10
        info["comp_items"] = crep["global"]["comp_items"]
        info["items"] = crep["global"]["items_total"]
    except Exception as e:
        print("warn: reports not read:", e)
    return info


def build_exams(site, rep):
    exam_cards = []
    for u in site.units:
        n = u["unit"]
        exam_cards.append(
            f'<article class="exam-card" id="unit-{n}"><div class="u-top" style="display:flex;gap:12px;align-items:center">'
            f'<span class="u-ico" style="width:46px;height:46px;border-radius:12px;background:var(--tint);border:1px solid var(--line);display:grid;place-items:center">{unit_icon(n)}</span>'
            f'<div><div class="u-no">الوحدة {n}</div><h3>{esc(u["title"])}</h3></div></div>'
            f'<div class="u-meta">4 نماذج (A، B، C، D) — 50 درجة لكل نموذج · 90 دقيقة · كتاب الوزارة صفحات {esc(u["page_range"])}</div>'
            '<div class="btn-row">'
            f'<a class="btn btn-green" href="exams/units/unit{n}_student.html">كراسة الطالب</a>'
            f'<a class="btn btn-gold" href="exams/units/unit{n}_teacher.html">دليل المعلم والمفاتيح</a>'
            f'<a class="btn btn-outline" href="exams/units/unit{n}_qa_report.html">تقرير QA</a>'
            '</div></article>')
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>النماذج الامتحانية</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("exam")}</span><div>
<h1>النماذج الامتحانية والعرض التفاعلي</h1>
<p>حزمة امتحانية كاملة لمادة البرمجة والذكاء الاصطناعي: {rep["forms"]} نموذجًا لوحدات المنهج (50 درجة لكل نموذج) و{rep["comp_forms"]} نماذج شاملة (100 درجة لكل نموذج)، بمفاتيح تفسيرية وسلالم تصحيح وإجابات نموذجية للمقالي ودراسة الحالة.</p>
<div class="chips"><span class="chip">{rep["forms"]} نموذج وحدة</span><span class="chip">{rep["comp_forms"]} نماذج شاملة</span><span class="chip">{rep["items"]} عنصرًا مفحوصًا</span><span class="chip">استقلالية 100%</span><span class="chip">0 أخطاء QA</span></div>
<div class="quick-tools"><a class="pill-link gold" href="quiz.html">{ico("quiz")} تقييم تفاعلي سريع ونتيجة على واتساب</a><a class="pill-link" href="lab.html">{ico("lab")} المعمل الافتراضي</a><a class="pill-link" href="sitemap.html">{ico("map")} خريطة الموقع</a></div>
</div></div>
</div>
</section>
<section class="section tight">
<div class="container">
<div class="grid grid-2">
<article class="card"><span class="f-ico">{ico("monitor")}</span><h3>العرض التفاعلي الموحد ({rep["forms"] + rep["comp_forms"]} نموذجًا)</h3><p>كل الأسئلة والإجابات في ملف واحد: الإجابة مخفية خلف زر «إظهار الإجابة» وتعرض الإجابة النموذجية وسلّم التصحيح، وعند الطباعة تُوزَّع الصفحات تلقائيًا على أقل عدد من أوراق A4.</p><div class="btn-row" style="margin-top:12px"><a class="btn btn-green" href="interactive.html">افتح العرض التفاعلي</a><a class="btn btn-outline" href="exams/interactive_exam_viewer.html" target="_blank" rel="noopener">نافذة جديدة</a></div></article>
<article class="card"><span class="f-ico">{ico("file")}</span><h3>الملفات المجمعة لكل الوحدات</h3><p>كراسة الطالب المجمعة ({rep["forms"]} نموذجًا) مجردة من الإجابات، ودليل المعلم المجمع بالمفاتيح وسلالم التصحيح، وتقرير تدقيق الجودة الشامل.</p><div class="btn-row" style="margin-top:12px"><a class="btn btn-green" href="exams/student_exam_papers.html">كراسة الطالب المجمعة</a><a class="btn btn-gold" href="exams/teacher_answer_key.html">دليل المعلم المجمع</a><a class="btn btn-outline" href="exams/qa_audit_report.html">تقرير QA</a></div></article>
</div>
</div>
</section>
<section class="section alt" id="units-exams">
<div class="container">
<div class="section-head"><span class="eyebrow on-light">نماذج الوحدات</span><h2>4 نماذج لكل وحدة (A–D)</h2><p>اختر الوحدة لتحميل كراسة الطالب أو دليل المعلم مع المفاتيح، أو افتح تقرير ضبط الجودة الخاص بها.</p></div>
<div class="exam-grid">{"".join(exam_cards)}</div>
</div>
</section>
<section class="section" id="print-guide">
<div class="container">
<div class="section-head"><span class="eyebrow on-light">الطباعة</span><h2>كيف تطبع النماذج بأقل عدد أوراق؟</h2><p>الطباعة تعمل من العرض التفاعلي مباشرة: صفحات A4 بإطار مزدوج وفواصل ذكية وألوان كما تظهر في المتصفح.</p></div>
<div class="steps">
<div class="step"><div><b>افتح العرض التفاعلي ثم اضغط «طباعة مع الإجابات والمفاتيح»</b><span>تظهر مفاتيح كل وحدة (وتشمل الإجابات النموذجية للمقالي ودراسة الحالة) بعد نماذجها وقبل الوحدة التالية، ثم النماذج الشاملة ومفاتيحها.</span></div></div>
<div class="step"><div><b>أو اختر «طباعة نسخة الطالب فقط»</b><span>تُخفى المفاتيح الموضوعية وتُدرج الإجابات النموذجية داخل النماذج المطبوعة لتكون كراسة مراجعة كاملة.</span></div></div>
<div class="step"><div><b>احسب الصفحات تلقائيًا</b><span>المحرك يختار أقل عدد صفحات (223 صفحة مع الإجابات، و108 صفحات لنسخة الطالب)، يمنع قصّ أي سؤال، ويكرر رأس الجدول عند امتداده لصفحة تالية.</span></div></div>
</div>
<div class="callout"><b>ملاحظة:</b> أول طباعة تحتاج ثانية إلى ثلاث ثوانٍ لحساب الصفحات، وتظهر رسالة «جارٍ توزيع الصفحات…». في نافذة الطباعة اختر مقاس A4 وفعّل «طباعة الخلفيات والرسوم» إن طلبها المتصفح.</div>
</div>
</section>
<section class="section alt" id="comprehensive">
<div class="container">
<div class="section-head"><span class="eyebrow on-light">النماذج الشاملة</span><h2>10 نماذج شاملة لكل المنهج (G1–G10)</h2><p>100 درجة و180 دقيقة لكل نموذج: 10 اختيار من متعدد + مطابقة 10×12 + صواب وخطأ 5 + ملء فراغ 5 + مقالي 2 + دراسة حالة (4 مهام). كل الأسئلة مركّبة بين وحدتين على الأقل وتغطي الدروس الـ23.</p></div>
<div class="badge-row"><span class="badge">36 سؤالًا لكل نموذج</span><span class="badge">100 درجة</span><span class="badge">180 دقيقة</span><span class="badge gold">أسئلة مركّبة بين الوحدات</span><span class="badge">تغطية 23 درسًا</span></div>
<div class="btn-row" style="margin-top:10px"><a class="btn btn-green" href="interactive.html">تصفّح النماذج الشاملة في العرض التفاعلي</a><a class="btn btn-outline" href="exams/interactive_exam_viewer.html#comp" target="_blank" rel="noopener">فتح مباشر عند G1</a></div>
</div>
</section>
<section class="section" id="qa">
<div class="container">
<div class="section-head"><span class="eyebrow on-light">ضبط الجودة</span><h2>تدقيق آلي: نتائج مطمئنة</h2></div>
<div class="grid grid-4">
<div class="card"><h3>{rep["items"]}</h3><p>نصًا مفحوصًا عبر الحزمتين ({rep["unit_items"]} للوحدات + {rep["comp_items"]} للشاملة)</p></div>
<div class="card"><h3>100%</h3><p>استقلالية النصوص — لا تكرار ولا تشابه عالٍ</p></div>
<div class="card"><h3>0</h3><p>أخطاء في فحصي الوحدات والنماذج الشاملة</p></div>
<div class="card"><h3>0</h3><p>تحذيرات — وتوزيع بلوم ومفاتيح متوازنة</p></div>
</div>
<p class="small" style="margin-top:14px"><a href="exams/qa_audit_report.html">افتح تقرير تدقيق الجودة الكامل ↗</a></p>
</div>
</section>
</main>'''
    return site.page(f"النماذج الامتحانية والعرض التفاعلي — {SUBJECT}",
                     "نماذج امتحانية معيارية لمادة البرمجة والذكاء الاصطناعي للصف الثاني الثانوي: 28 نموذج وحدة + 10 نماذج شاملة بمفاتيح تفسيرية وسلالم تصحيح وعرض تفاعلي وطباعة ذكية.",
                     body, 0, "exams")


def build_interactive(site, rep):
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>العرض التفاعلي</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("monitor")}</span><div>
<h1>العرض التفاعلي والطباعة</h1>
<p>ملف واحد يجمع {rep["forms"]} نموذجًا للوحدات و{rep["comp_forms"]} نماذج شاملة. على الشاشة: اضغط «إظهار الإجابة» تحت أي سؤال. عند الطباعة: مفاتيح كل وحدة بعد نماذجها، ثم مفاتيح النماذج الشاملة، بتوزيع تلقائي على أقل عدد من أوراق A4.</p>
<div class="chips"><span class="chip">{rep["forms"] + rep["comp_forms"]} نموذجًا</span><span class="chip">إجابة مخفية لكل سؤال</span><span class="chip">إجابات نموذجية للمقالي</span><span class="chip">طباعة A4 بأقل أوراق</span></div>
</div></div>
</div>
</section>
<section class="section tight">
<div class="container">
<div class="steps">
<div class="step"><div><b>على الشاشة</b><span>اضغط «إظهار الإجابة» تحت أي سؤال لتظهر الإجابة الصحيحة والتفسير والإجابة النموذجية وسلّم التصحيح. زر «إظهار/إخفاء كل الأجوبة» يفتح الكل أو يغلقه.</span></div></div>
<div class="step"><div><b>اطبع مع الإجابات والمفاتيح</b><span>تُطبع مفاتيح كل وحدة (وتشمل الإجابات النموذجية للمقالي ودراسة الحالة) بعد نماذجها وقبل الوحدة التالية، ثم النماذج الشاملة ومفاتيحها، ثم تقرير الجودة.</span></div></div>
<div class="step"><div><b>أو اطبع نسخة الطالب فقط</b><span>تُخفى المفاتيح الموضوعية وتُدرج الإجابات النموذجية للمقالي ودراسة الحالة داخل النماذج المطبوعة.</span></div></div>
<div class="step"><div><b>توزيع تلقائي ذكي</b><span>صفحات A4 بإطار مزدوج وألوان مطابقة للمتصفح، تقسيم الجداول الطويلة مع تكرار رأسها، وترقيم الصفحات — دون قصّ أي محتوى.</span></div></div>
</div>
</div>
</section>
<section class="section tight">
<div class="container">
<div class="viewer-frame">
<div class="vf-bar"><strong>العرض التفاعلي الموحد — 38 نموذجًا</strong><span><a class="pill-link gold" href="exams/interactive_exam_viewer.html" target="_blank" rel="noopener">فتح في نافذة جديدة ↗</a> <a class="pill-link" href="exams.html">صفحة النماذج</a></span></div>
<iframe id="viewerFrame" data-base="exams/interactive_exam_viewer.html" src="exams/interactive_exam_viewer.html" title="العرض التفاعلي للنماذج الامتحانية" loading="lazy"></iframe>
</div>
<p class="small" style="margin-top:10px">إذا لم يظهر العرض داخل الإطار، استخدم زر «فتح في نافذة جديدة». الطباعة من داخل الإطار تعمل على الملف كاملًا.</p>
</div>
</section>
</main>'''
    return site.page(f"العرض التفاعلي والطباعة — {SUBJECT}",
                     "العرض التفاعلي للنماذج الامتحانية: 28 نموذج وحدة و10 نماذج شاملة مع إجابات مخفية خلف زر «إظهار الإجابة» وطباعة ذكية على أقل عدد من أوراق A4.",
                     body, 0, "interactive")


def build_about(site, rep):
    teacher_bits = " - ".join(PHONES)
    timeline = [
        ("2018 — الآن", "أخصائي نظم ومعلومات أول (Senior Computer & Information Systems Specialist)", "وزارة التربية والتعليم، مصر",
         "قيادة مشروع تحديث البنية التحتية التقنية على المستوى الوطني، وتقييم مدارس STEM وتطوير مناهج التكنولوجيا، وتصميم استراتيجيات التحول الرقمي في التعليم."),
        ("2013 — 2020", "مدير أنظمة الصيانة والأمن (Maintenance & Security Systems Manager)", "جولدن أمبشن، جدة",
         "إدارة أنظمة الأمن والصيانة في مطار الملك عبدالعزيز الدولي، وتحقيق 100% كفاءة تشغيلية للأنظمة الحيوية، وقيادة فرق تقنية متعددة التخصصات."),
        ("2010 — 2013", "مدير أنظمة المؤسسات (Enterprise Systems Lead)", "آرابيان كونترول جروب، الدمام",
         "قيادة مشاريع تنفيذ أنظمة Oracle للبلديات والجهات الحكومية."),
    ]
    tl = "".join(
        f'<li><div class="tl-when">{esc(w)}</div><div class="tl-role">{esc(r)}</div>'
        f'<div class="tl-org">{esc(o)}</div><div class="tl-note">{esc(n)}</div></li>'
        for w, r, o, n in timeline)
    link_cards = [
        ("user", "الحساب الرسمي على GitHub", "mhshahe — كل المشروعات والمصادر المفتوحة", GITHUB, "github.com/mhshahe"),
        ("cert", "السيرة الذاتية والبرتفوليو", "CV مهني بالعربية والإنجليزية: الخبرات والمهارات والإنجازات", LINKS["cv"], "mhshahe.github.io/cv"),
        ("file", "الخطاب التنفيذي (Cover Letter)", "خطاب تعريفي بالعربية والإنجليزية مع روابط الأعمال", LINKS["cover"], "mhshahe.github.io/cover_letter"),
        ("book", "دليل المشروعات البحثية", "50 مشروعًا بحثيًا وتطبيقيًا موزعة على وحدات المنهج السبع", LINKS["project"], "mhshahe.github.io/project"),
        ("code", "كتاب C++ الشامل", "كتاب إلكتروني عربي لتعلّم C++ من أول سطر برمجي حتى مشاريع حقيقية", LINKS["cpp"], "github.com/mhshahe/c"),
        ("check", "اختبارات تفاعلية للوحدات", "امتحانات تفاعلية للوحدات الأولى والثانية والثالثة للصف الثاني الثانوي", LINKS["unit1"], "mhshahe.github.io/unit1"),
        ("chat", "برنامج منبّه الذاكرين والمسبحة", "تطبيق أذكار المسلم والمسبحة الإلكترونية", LINKS["azkar"], "github.com/mhshahe/Azkar"),
        ("spark", "منصة كوريو — أكواد الطلاب", "روابط الحصول على أكواد المنصة اليابانية Qureo للطلاب", LINKS["qureo"], "github.com/mhshahe/qureo"),
    ]
    cards = "".join(
        f'<article class="card link-card"><span class="f-ico">{ico(k)}</span><div><b>{esc(t)}</b><span>{esc(d)}</span>'
        f'<a class="pill-link" href="{esc(u)}" target="_blank" rel="noopener">{esc(lbl)} ↗</a></div></article>'
        for k, t, d, u, lbl in link_cards)
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>عن المهندس</span></nav>
<div class="about-top" style="margin-top:8px">
<figure class="about-photo"><img src="assets/img/people/shahin-portrait.webp" alt="المهندس محمد محمود شاهين" width="741" height="1024"><figcaption><b>{esc(TEACHER)}</b><span>{esc(ROLE)}</span></figcaption></figure>
<div class="about-name">
<h1>{esc(TEACHER)}</h1>
<p class="about-role">{esc(ROLE)}</p>
<p class="about-org">{esc(ORG)}</p>
<p>مهندس نظم معلومات ومعلم خبير للبرمجة والذكاء الاصطناعي، بخبرة تمتد أكثر من 25 عامًا في تصميم وتنفيذ أنظمة المؤسسات وقيادة مشاريع التحول الرقمي في مصر ودول الخليج العربي. صمّم هذا الموقع ليكون مرجعًا متكاملًا لطلاب الصف الثاني الثانوي (البكالوريا المصرية) في مادة البرمجة والذكاء الاصطناعي.</p>
<div class="about-contact">{phones_html()}<a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("chat")} واتساب</a><a href="mailto:{EMAIL}">{ico("file")} البريد</a></div>
<div class="btn-row"><a class="btn btn-navy" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">تواصل عبر واتساب</a><a class="btn btn-ghost" href="{LINKS["cv"]}" target="_blank" rel="noopener">السيرة الذاتية</a><a class="btn btn-ghost" href="{GITHUB}" target="_blank" rel="noopener">GitHub</a></div>
<img class="about-sign" src="assets/img/people/calligraphy-2.jpg" alt="توقيع المهندس محمد محمود شاهين" width="512" height="382" loading="lazy">
</div>
</div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="grid grid-3" style="margin-bottom:20px">
<div class="card"><span class="f-ico">{ico("clock")}</span><h3>+25 سنة</h3><p>خبرة في نظم المعلومات وهندسة البرمجيات والذكاء الاصطناعي.</p></div>
<div class="card"><span class="f-ico">{ico("check")}</span><h3>100%</h3><p>كفاءة تشغيلية للأنظمة الحيوية في بيئات عالية المخاطر.</p></div>
<div class="card"><span class="f-ico">{ico("cert")}</span><h3>PMP · ITIL · CCNA · OCP</h3><p>شهادات مهنية في إدارة المشروعات والبنية التقنية وقواعد البيانات.</p></div>
</div>

<div class="section-head"><span class="eyebrow on-light">المسيرة المهنية</span><h2>الخبرات العملية</h2></div>
<ul class="timeline">{tl}</ul>

<div class="section-head" style="margin-top:26px"><span class="eyebrow on-light">صوري</span><h2>معرض الصور والتوقيع</h2><p>صور المهندس الشخصية وتوقيعه وأعماله الفنية — منشورة على GitHub في مستودع mhshahe/my_photos.</p></div>
<div class="about-gallery">
<figure><img src="assets/img/people/shahin-portrait-3.jpg" alt="المهندس محمد محمود شاهين — صورة شخصية" width="1760" height="2432" loading="lazy"><figcaption>المهندس محمد محمود شاهين</figcaption></figure>
<figure><img src="assets/img/people/shahin-portrait-2.jpg" alt="المهندس محمد محمود شاهين — صورة ببدلة كحلية" width="864" height="1184" loading="lazy"><figcaption>صورة رسمية أخرى</figcaption></figure>
<figure><img src="assets/img/people/calligraphy-1.jpg" alt="توقيع المهندس محمد محمود شاهين" width="640" height="480" loading="lazy"><figcaption>توقيع المهندس</figcaption></figure>
<figure><img src="assets/img/people/calligraphy-2.jpg" alt="من أعمال الخط العربي للمهندس محمد محمود شاهين" width="512" height="382" loading="lazy"><figcaption>لمسة من الخط العربي</figcaption></figure>
<figure><img src="assets/img/people/shahin-full.webp" alt="المهندس محمد محمود شاهين — الصورة الكاملة" width="1760" height="2432" loading="lazy"><figcaption>الصورة الرسمية الكاملة</figcaption></figure>
<figure><img src="assets/img/people/shahin-portrait.webp" alt="المهندس محمد محمود شاهين — بورتريه" width="741" height="1024" loading="lazy"><figcaption>بورتريه</figcaption></figure>
</div>

<div class="section-head" style="margin-top:26px"><span class="eyebrow on-light">روابطي</span><h2>أعمالي على GitHub</h2><p>سيرتي الذاتية، وبرتفوليو أعمالي، وكتبي وتطبيقاتي — كلها على GitHub.</p></div>
<div class="grid grid-2">{cards}</div>

<section class="promo-band about-promo" aria-label="دعوة للتواصل">
<div class="promo-grid">
<figure class="promo-photo"><img src="assets/img/people/shahin-portrait-3.jpg" alt="المهندس محمد محمود شاهين" width="1760" height="2432" loading="lazy"><figcaption>{esc(TEACHER)}</figcaption></figure>
<div>
<span class="eyebrow">دعوة</span>
<h2>موقع تعليمي متكامل بإشراف <span>{esc(TEACHER)}</span></h2>
<p>شرح كامل • تسجيل صوتي لكل صفحة • معمل افتراضي • تقييم تفاعلي يرسل النتيجة على واتساب • {rep["forms"] + rep["comp_forms"]} نموذجًا امتحانيًا. شارك الموقع مع زملائك ومعلميك، وتواصل مع المهندس لأي سؤال أو مشروع بحثي.</p>
<div class="btn-row"><a class="btn btn-gold" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("chat")} واتساب</a><a class="btn btn-ghost" href="quiz.html">{ico("quiz")} ابدأ التقييم</a><a class="btn btn-ghost" href="lab.html">{ico("lab")} المعمل الافتراضي</a></div>
</div>
</div>
</section>

<section class="section tight" style="padding:22px 0 4px">
<div class="cta-band"><div><h2>عندك سؤال في المنهج أو مشروع بحثي؟</h2><p>تواصل مع المهندس محمد محمود شاهين: {esc(teacher_bits)}</p></div><div class="btn-row"><a class="btn btn-gold" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">واتساب</a><a class="btn btn-ghost" href="mailto:{EMAIL}">البريد الإلكتروني</a></div></div>
</section>
</div>
</section>
</main>'''
    return site.page(f"عن المهندس محمد محمود شاهين — {SUBJECT}",
                     f"{TEACHER} — {ROLE}، {ORG}. السيرة الذاتية والبرتفوليو وروابط GitHub والتواصل. إعداد موقع منهج البرمجة والذكاء الاصطناعي للصف الثاني الثانوي.",
                     body, 0, "about")


def build_quiz_bank():
    """Objective questions (MCQ + true/false + fill) from the unit and comprehensive forms."""
    items = []
    for n in range(1, 8):
        for p in sorted(glob.glob(os.path.join(ROOT, "data", "forms", f"u{n}_*.json"))):
            f = json.load(open(p, encoding="utf-8"))
            src = f"نموذج {f.get('id', '')} — الوحدة {n}"
            for m in f.get("mcq", []):
                items.append({"u": n, "l": [m["lesson"]], "t": "mcq", "q": m["stem"], "o": m["options"],
                              "a": m["answer"], "e": m.get("explain", ""), "s": src})
            for m in f.get("tf", []):
                items.append({"u": n, "l": [m["lesson"]], "t": "tf", "q": m["text"],
                              "a": 0 if m["answer"] else 1, "e": m.get("correction", ""), "s": src})
            for m in f.get("fill", []):
                items.append({"u": n, "l": [m["lesson"]], "t": "fill", "q": m["text"],
                              "a": m["answer"], "e": "", "s": src})
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "comp", "form_G*.json"))):
        f = json.load(open(p, encoding="utf-8"))
        src = f"نموذج شامل {f.get('id', '')}"
        for m in f.get("mcq", []):
            items.append({"u": 0, "l": m.get("lessons", []), "t": "mcq", "q": m["stem"], "o": m["options"],
                          "a": m["answer"], "e": m.get("explain", ""), "s": src})
        for m in f.get("tf", []):
            items.append({"u": 0, "l": m.get("lessons", []), "t": "tf", "q": m["text"],
                          "a": 0 if m["answer"] else 1, "e": m.get("correction", ""), "s": src})
        for m in f.get("fill", []):
            items.append({"u": 0, "l": m.get("lessons", []), "t": "fill", "q": m["text"],
                          "a": m["answer"], "e": "", "s": src})
    return items


def build_quiz(site, g, bank):
    scopes = [{"id": "all", "label": "شامل المنهج — أسئلة عشوائية من كل الوحدات والنماذج الشاملة"}]
    for u in site.units:
        scopes.append({"id": f"unit-{u['unit']}", "label": f"الوحدة {u['unit']}: {u['title']} — أسئلة هذه الوحدة"})
    for u in site.units:
        for l in u["lessons"]:
            scopes.append({"id": f"lesson-{l['code']}", "label": f"الدرس {l['code']}: {l['title']}"})
    quiz = {"items": bank, "scopes": scopes, "wa": WHATSAPP, "teacher": TEACHER}
    data = json.dumps(quiz, ensure_ascii=False).replace("</", "<\\/")
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>التقييم التفاعلي</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("quiz")}</span><div>
<h1>التقييم التفاعلي — اختبر نفسك وأرسل نتيجتك على واتساب</h1>
<p>أسئلة من نماذج المنهج الرسمية: اختيار من متعدد، وصح أم خطأ، وأكمل الفراغ — بتصحيح فوري وشرح لكل إجابة. اختر الوحدة أو الدرس أو «شامل المنهج»، وبعد النتيجة اكتب بياناتك وأرسلها بضغطة واحدة إلى المهندس <b>{esc(TEACHER)}</b> على واتساب.</p>
<div class="chips"><span class="chip">{len(bank)} سؤالًا في البنك</span><span class="chip">تصحيح فوري وشرح</span><span class="chip">مؤقت زمني</span><span class="chip">مراجعة الإجابات</span><span class="chip">إرسال النتيجة على واتساب</span><a class="pill-link" href="exams.html">النماذج الامتحانية الكاملة</a><a class="pill-link" href="lab.html">المعمل الافتراضي</a></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="quiz-setup" id="quizSetup">
<h2>بيانات الطالب واختيار الاختبار</h2>
<p class="small" style="margin-bottom:12px">اكتب بياناتك ليبقى اسمك على نتيجتك التي تُرسل إلى المهندس. اسم الطالب مطلوب، وباقي البيانات اختيارية.</p>
<div class="qz-grid">
<div class="qz-field"><label for="qzName">اسم الطالب <span class="req">*</span></label><input type="text" id="qzName" autocomplete="name" placeholder="الاسم الثلاثي مثلًا" required></div>
<div class="qz-field"><label for="qzSchool">المدرسة / الإدارة التعليمية</label><input type="text" id="qzSchool" autocomplete="organization" placeholder="مثال: إدارة قلين التعليمية"></div>
<div class="qz-field"><label for="qzScope">نطاق التقييم</label><select id="qzScope"></select></div>
<div class="qz-field"><label for="qzCount">عدد الأسئلة</label><select id="qzCount"><option value="10">10 أسئلة</option><option value="15" selected>15 سؤالًا</option><option value="20">20 سؤالًا</option><option value="30">30 سؤالًا</option></select></div>
<div class="qz-field full"><label for="qzClass">الصف / الفصل</label><input type="text" id="qzClass" value="الصف الثاني الثانوي" autocomplete="off"></div>
</div>
<p class="qz-error" id="qzError" role="alert"></p>
<div class="btn-row"><button type="button" class="btn btn-navy" id="qzStart">ابدأ التقييم ▶</button></div>
<p class="small" style="margin:10px 0 0">ملاحظة: لا تُرسل أي بيانات تلقائيًا. بعد انتهاء الأسئلة تظهر نتيجتك مع زر «إرسال النتيجة للمهندس على واتساب» فتضغط أنت زر الإرسال في واتساب.</p>
<div class="quiz-side-card"><img src="assets/img/people/shahin-portrait-2.jpg" alt="المهندس محمد محمود شاهين" width="864" height="1184" loading="lazy"><p><b>إشراف: {esc(TEACHER)} — {esc(ROLE)}</b><br>أسئلة التقييم مأخوذة من نماذج المنهج التي أعدّها المهندس، مع شرح لكل إجابة.</p></div>
</div>

<div class="quiz-run" id="quizRun" hidden aria-live="polite">
<div class="qz-bar"><i id="qzBar"></i></div>
<div class="qz-meta"><span id="qzPos">السؤال 1</span><span id="qzScore">صحيح: 0</span><span id="qzTimer">00:00</span></div>
<div class="qz-card">
<span class="qz-kind" id="qzKind"></span>
<p class="qz-q" id="qzQ"></p>
<div class="qz-options" id="qzOptions"></div>
<div class="qz-fill-row" id="qzFillRow" hidden><input type="text" id="qzFill" placeholder="اكتب الإجابة…" autocomplete="off" aria-label="أكمل الفراغ"><button type="button" class="btn btn-navy" id="qzFillOk">تأكيد الإجابة</button></div>
<div class="qz-feedback" id="qzFeedback" role="status"></div>
<div class="qz-actions"><button type="button" class="btn btn-ghost" id="qzQuit">إنهاء وعرض النتيجة</button><button type="button" class="btn btn-gold" id="qzNext" hidden>السؤال التالي ←</button></div>
</div>
</div>

<div class="quiz-result" id="quizResult" hidden>
<div class="qz-result-top">
<svg class="qz-ring" viewBox="0 0 200 200" role="img" aria-label="نسبة النتيجة">
<circle cx="100" cy="100" r="82" fill="none" stroke="#DCE9F3" stroke-width="16"/>
<circle id="qzRingBar" cx="100" cy="100" r="82" fill="none" stroke="#C9A227" stroke-width="16" stroke-linecap="round" stroke-dasharray="515.2" stroke-dashoffset="515.2" transform="rotate(-90 100 100)"/>
<text id="qzRingPct" x="100" y="104" text-anchor="middle" font-size="34" font-weight="800" fill="#082B4F">0%</text>
<text x="100" y="130" text-anchor="middle" font-size="13" font-weight="700" fill="#3F555C">النتيجة</text>
</svg>
<div>
<h2>نتيجتك</h2>
<div class="qz-big" id="qzBig"></div>
<p id="qzResMsg" style="color:var(--slate)"></p>
<div class="qz-student" id="qzStudent"></div>
<div class="btn-row"><a class="btn btn-wa" id="qzWa" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("chat")} إرسال النتيجة للمهندس على واتساب</a><button type="button" class="btn btn-ghost" id="qzCopy">نسخ النتيجة</button><button type="button" class="btn btn-gold" id="qzAgain">إعادة المحاولة</button></div>
<p class="small" id="qzWaNote" style="margin-top:8px"></p>
</div>
</div>
<div class="qz-review" id="qzReview"></div>
</div>
</div>
</section>
</main>
<script type="application/json" id="quizData">{data}</script>'''
    desc = (f"تقييم تفاعلي لمادة البرمجة والذكاء الاصطناعي: {len(bank)} سؤالًا من نماذج المنهج "
            "بتصحيح فوري ومراجعة، مع إرسال النتيجة وبيانات الطالب إلى المهندس محمد محمود شاهين على واتساب.")
    return site.page(f"التقييم التفاعلي — {SUBJECT}", desc, body, 0, "quiz",
                     '<script src="assets/quiz.js"></script>')


def _lab_card(lab_id, title, desc, tag, key, inner, wide=False):
    cls = "lab-card lab-wide" if wide else "lab-card"
    return (
        f'<article class="{cls}" id="{lab_id}">'
        f'<header class="lab-head"><span class="f-ico">{ico(key)}</span><div>'
        f'<span class="lab-tag">{esc(tag)}</span><h2>{esc(title)}</h2><p>{esc(desc)}</p></div></header>'
        f'<div class="lab-body">{inner}</div></article>')


def build_lab(site):
    jump = "".join(f'<a class="pill-link" href="#{i}">{ico(k)} {esc(t)}</a>' for i, t, d, ul, k in LABS)
    crypto_inner = '''
<div class="lab-ctrl"><label for="ccText">اكتب رسالة بالإنجليزية (الحروف العربية تبقى كما هي):</label></div>
<div class="lab-ctrl"><textarea id="ccText" rows="2" spellcheck="false" aria-label="نص الرسالة">HELLO WORLD</textarea></div>
<div class="lab-ctrl"><label for="ccKey">مفتاح التشفير K:</label><input type="range" id="ccKey" min="1" max="25" value="3"><span class="lab-val" id="ccKeyVal">3</span>
<button type="button" class="pm-step cc-preset" data-key="3">K = 3</button><button type="button" class="pm-step cc-preset" data-key="13">ROT13 (K = 13)</button><button type="button" class="pm-step cc-preset" data-key="7">K = 7</button></div>
<div class="lab-pair">
<div class="lab-box enc"><h3>النص المشفّر — C = (P + K) mod 26</h3><div class="mono" id="ccEnc">—</div></div>
<div class="lab-box"><h3>فكّ التشفير بالمفتاح نفسه — P = (C − K) mod 26</h3><div class="mono" id="ccDec">—</div></div>
</div>
<p class="lab-note"><b>الفكرة:</b> هذا هو <b>التشفير المتماثل</b> (نفس المفتاح للتشفير وفكّ التشفير). لو عرف أحد المفتاح K استطاع قراءة الرسالة؛ لذلك يحتاج الطرفان إلى تبادل المفتاح بطريقة آمنة — وهذا ما يفعله HTTPS بدمج التشفير المتماثل مع غير المتماثل. جرّب K = 13 (ROT13) ولاحظ أن التشفير مرتين يعيد النص الأصلي.</p>'''

    web_inner = '''
<svg class="lab-svg" viewBox="0 0 800 230" role="img" aria-label="رسم توضيحي: المتصفح يرسل طلب HTTP إلى الخادم والخادم يرد بالصفحة">
<rect x="0" y="0" width="800" height="230" fill="#F3F7FA"/>
<line x1="130" y1="108" x2="660" y2="108" stroke="#9FB8C9" stroke-width="3" stroke-dasharray="8 8"/>
<rect x="42" y="48" width="118" height="120" rx="12" fill="#0E3F73"/>
<rect x="58" y="64" width="86" height="16" rx="4" fill="#1C5C9C"/>
<rect x="58" y="88" width="86" height="16" rx="4" fill="#1C5C9C"/>
<rect x="58" y="112" width="86" height="16" rx="4" fill="#1C5C9C"/>
<circle cx="70" cy="148" r="6" fill="#FFD66B"/><circle cx="90" cy="148" r="6" fill="#36C08A"/>
<text x="101" y="198" text-anchor="middle" font-size="15" font-weight="800" fill="#082B4F">الخادم — Server</text>
<rect x="628" y="40" width="144" height="136" rx="12" fill="#FFFDF7" stroke="#0E3F73" stroke-width="3"/>
<rect x="628" y="40" width="144" height="26" rx="10" fill="#0E3F73"/>
<circle cx="642" cy="53" r="4" fill="#FFD66B"/><circle cx="655" cy="53" r="4" fill="#FF8A5C"/><circle cx="668" cy="53" r="4" fill="#7FD1A8"/>
<rect x="642" y="80" width="86" height="10" rx="4" fill="#C3D8E6"/>
<rect x="642" y="100" width="116" height="40" rx="6" fill="#E3EEF7" stroke="#B9D2E2"/>
<circle cx="666" cy="120" r="8" fill="#0E3F73" opacity=".85"/>
<path d="M706 126 l7-10 l5 6 l6-9 l6 8" fill="none" stroke="#B03A10" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<text x="700" y="198" text-anchor="middle" font-size="15" font-weight="800" fill="#082B4F">المتصفح — العميل</text>
<text x="395" y="90" text-anchor="middle" direction="ltr" font-size="12.5" font-weight="700" fill="#3F555C">HTTP GET /index.html</text>
<path d="M300 102 l13 -6 v12 z" fill="#0E3F73"/>
<text x="395" y="140" text-anchor="middle" direction="ltr" font-size="12.5" font-weight="700" fill="#3F555C">200 OK + HTML</text>
<path d="M500 121 l13 -6 v12 z" fill="#B03A10"/>
<circle id="wsPacket" cx="660" cy="108" r="11" fill="#FFD66B" stroke="#8A5200" stroke-width="2" style="opacity:0"/>
</svg>
<div class="lab-ctrl"><button type="button" class="btn btn-navy" id="wsRun">اطلب الصفحة من الخادم</button><button type="button" class="btn btn-ghost" id="wsReset">إعادة الضبط</button></div>
<ol class="ws-log" id="wsLog">
<li><span class="ws-n">1</span><span><b>طلب:</b> المتصفح يرسل طلب <code>HTTP GET /index.html</code> إلى الخادم عبر الإنترنت.</span></li>
<li><span class="ws-n">2</span><span><b>استجابة:</b> الخادم يرد بحالة <code>200 OK</code> مع ملف HTML للصفحة.</span></li>
<li><span class="ws-n">3</span><span><b>موارد إضافية:</b> المتصفح يطلب ملفات CSS وJavaScript والصور ليكتمل شكل الصفحة.</span></li>
<li class="ws-ok"><span class="ws-n">4</span><span><b>عرض:</b> المتصفح يبني شجرة عناصر الصفحة ويرسمها أمام المستخدم.</span></li>
</ol>
<p class="lab-note"><b>الفكرة:</b> المتصفح هو <b>العميل</b> الذي يطلب، والخادم هو من يرد. جرّب أن تتخيل ماذا يحدث لو كان الموقع يستخدم HTTP بدون تشفير: يمكن لأي طرف في الطريق قراءة الطلب. لذلك تستخدم المواقع HTTPS.</p>'''

    ux_inner = '''
<div class="lab-ctrl"><div class="ux-toggle" role="group" aria-label="اختر نسخة الصفحة"><button type="button" id="uxBad" aria-pressed="true">قبل التحسين</button><button type="button" id="uxGood" aria-pressed="false">بعد التحسين</button></div></div>
<div id="uxStage">
<div class="ux-mock bad" id="uxMock" aria-live="polite">
<div class="ux-bar"><span class="ux-dot"></span><span class="ux-dot"></span><span class="ux-dot"></span><span class="ux-url">example.com</span></div>
<div class="ux-page">
<div class="ux-nav"><span>الرئيسية</span><span>عننا</span><span>اتصل بينا</span></div>
<h4>أهلًا بكم في موقعنا</h4>
<p>نحن نقدم خدمات متنوعة وكثيرة لجميع العملاء في مختلف المجالات ونعمل منذ فترة طويلة ونسعى دائمًا لتقديم الأفضل بإذن الله تعالى.</p>
<span class="ux-cta">احجز موعدك الآن</span>
<div class="ux-cols"><div class="ux-tile">خدمة 1 — تفاصيل</div><div class="ux-tile">خدمة 2 — تفاصيل</div><div class="ux-tile">خدمة 3 — تفاصيل</div></div>
</div>
</div>
<ul class="ux-notes bad" style="margin-top:10px">
<li>تباين ضعيف: نص رمادي فاتح على خلفية رمادية.</li>
<li>محاذاة غير منتظمة وترتيب الأعمدة مبعثر (خدمة 2 قبل 1).</li>
<li>لا توجد أولوية: العنوان والشرح والزر بالحجم والوضوح نفسه.</li>
<li>زر دعوة باهت لا يلفت الانتباه.</li>
</ul>
<ul class="ux-notes good" style="margin-top:10px">
<li>تباين قوي: كحلي على أبيض وزر واضح.</li>
<li>محاذاة على شبكة منتظمة وترتيب منطقي 1 ثم 2 ثم 3.</li>
<li>تسلسل بصري: العنوان أكبر ثم الشرح ثم الزر.</li>
<li>زر دعوة محدد وواضح: «احجز موعدك الآن».</li>
</ul>
</div>
<p class="lab-note"><b>الفكرة:</b> مبادئ التصميم الأربعة <b>CRAP</b>: التقابل (Contrast)، والتكرار (Repetition)، والمحاذاة (Alignment)، والتقارب (Proximity). بدّل بين «قبل» و«بعد» ولاحظ الفرق في كل مبدأ.</p>'''

    data_inner = '''
<div class="lab-ctrl"><label for="dataInput">أدخل أرقامًا مفصولة بفاصلة (مثل درجات 6 طلاب):</label></div>
<div class="lab-ctrl"><input type="text" id="dataInput" inputmode="decimal" spellcheck="false" style="flex:1 1 240px" aria-label="الأرقام"><button type="button" class="btn btn-gold" id="dataOutlier">أضف قيمة شاذة (45)</button><button type="button" class="btn btn-ghost" id="dataReset">استعد البيانات</button></div>
<div class="stat-grid">
<div class="stat-box"><span>عدد القيم</span><b id="stCount">0</b></div>
<div class="stat-box hot"><span>المتوسط (Mean)</span><b id="stMean">—</b></div>
<div class="stat-box"><span>الوسيط (Median)</span><b id="stMedian">—</b></div>
<div class="stat-box"><span>المدى (Range)</span><b id="stRange">—</b></div>
</div>
<div class="lab-box"><h3>التمثيل بالرسم البياني — رسم SVG</h3><svg id="dataChart" class="chart-svg" viewBox="0 0 640 250" role="img" aria-label="رسم بياني بالأعمدة للبيانات المدخلة"></svg></div>
<p class="lab-note" id="dataNote" style="display:none"><b>ماذا حدث؟</b> القيمة الشاذة (45) رفعت <b>المتوسط</b> أكثر بكثير مما أثّرت في <b>الوسيط</b>؛ لأن الوسيط يعتمد على ترتيب القيم لا على مجموعها. لذلك يُفضَّل الوسيط عند وجود قيم شاذة، وهذا من خطوات <b>تنقية البيانات</b>.</p>
<p class="lab-hint">جرّب تغيير الأرقام ولاحظ كيف يتغير الرسم البياني والمتوسط والوسيط والمدى.</p>'''

    ml_inner = '''
<div class="ml-wrap">
<canvas id="mlCanvas" class="ml-canvas" width="560" height="420" aria-label="لوحة تدريب المصنّف: اضغط على اللوحة لإضافة نقاط"></canvas>
<div class="ml-side">
<h3 style="margin:0;font-size:.92rem;color:var(--navy-900)">اختر صنف النقطة ثم اضغط على اللوحة:</h3>
<div class="ml-mode" role="group" aria-label="صنف النقطة">
<button type="button" data-cls="0" aria-pressed="true"><span class="dot"></span> ناجح</button>
<button type="button" data-cls="1" aria-pressed="false"><span class="dot"></span> راسب</button>
</div>
<div class="lab-ctrl"><button type="button" class="btn btn-navy" id="mlTrain">درّب النموذج</button><button type="button" class="btn btn-ghost" id="mlClear">امسح النقاط</button></div>
<div class="ml-result" id="mlResult" aria-live="polite"></div>
<p class="lab-hint"><b>كيف يتعلم النموذج؟</b> يبدأ بخطّ قرار عشوائي، وكلما أخطأ في نقطة يصحّح أوزانه قليلًا، ويكرر ذلك حتى يفصل الصنفين — هذا هو <b>التعلّم الخاضع للإشراف</b> بحساب خطأ بسيط.</p>
</div>
</div>'''

    cards = (
        _lab_card("lab-crypto", "مختبر التشفير: كيف تحمي البيانات؟",
                  "شفّر رسالة بمفتاح قيصر واكتشف لماذا يكفي المفتاح نفسه للتشفير وفكّ التشفير.",
                  "الوحدة 2 — أمن الشبكات", "shield", crypto_inner)
        + _lab_card("lab-web", "مختبر الويب: رحلة الطلب من المتصفح إلى الخادم",
                    "شاهد رحلة طلب الصفحة: طلب HTTP، ثم استجابة الخادم، ثم رسم الصفحة.",
                    "الوحدة 3 — تطبيقات الويب", "globe", web_inner)
        + _lab_card("lab-ux", "مختبر تجربة المستخدم: صفحة قبل وصفحة بعد",
                    "بدّل بين نسختين من الصفحة نفسها ولاحظ أثر مبادئ CRAP على الوضوح والجاذبية.",
                    "الوحدة 4 — تصميم الويب", "spark", ux_inner)
        + _lab_card("lab-data", "مختبر البيانات: المتوسط والوسيط والقيمة الشاذة",
                    "أدخل أرقامًا وشاهد الرسم البياني والإحصاءات، ثم أضف قيمة شاذة ولاحظ الفرق.",
                    "الوحدتان 5 و6 — البيانات والإحصاء", "chart", data_inner)
        + _lab_card("lab-ml", "مختبر تعلّم الآلة: درّب أول مصنّف لك",
                    "أضف نقاط بيانات من صنفين وشاهد النموذج يتعلم حدّ القرار خطوة بخطوة.",
                    "الوحدتان 1 و7 — الذكاء الاصطناعي", "cpu", ml_inner, wide=True)
    )
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>المعمل الافتراضي</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("lab")}</span><div>
<h1>المعمل الافتراضي — تعلّم بالتجربة</h1>
<p>خمس تجارب تفاعلية تشرح أفكار المنهج بالتشغيل لا بالحفظ: التشفير، ورحلة الويب، وتجربة المستخدم، والإحصاء والبيانات، وتدريب مصنّف تعلّم آلة. كل تجربة تحمل فكرتها العلمية ورمزها من الوحدة.</p>
<div class="quick-tools">{jump}</div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="section-lead-photo"><img src="assets/img/people/shahin-portrait-2.jpg" alt="المهندس محمد محمود شاهين" width="864" height="1184" loading="lazy"><p><b>المعمل الافتراضي من إعداد {esc(TEACHER)} — {esc(ROLE)}.</b> كل التجارب تعمل داخل المتصفح مباشرة بدون أي برامج أو تسجيل، ومبنية على أفكار وحدات المنهج السبع لربط النظرية بالتطبيق.</p></div>
<div class="lab-grid" style="margin-top:16px">{cards}</div>
<div class="cta-band" style="margin-top:20px"><div><h2>جرّبت المعمل؟ اختبر نفسك الآن</h2><p>أسئلة من نماذج المنهج بتصحيح فوري، ونتيجتك تُرسل إلى المهندس على واتساب.</p></div><div class="btn-row"><a class="btn btn-gold" href="quiz.html">{ico("quiz")} التقييم التفاعلي</a><a class="btn btn-ghost" href="lessons.html">العودة إلى الدروس</a></div></div>
</div>
</section>
</main>'''
    desc = ("المعمل الافتراضي لمادة البرمجة والذكاء الاصطناعي: 5 تجارب تفاعلية — التشفير، "
            "الويب، تجربة المستخدم، البيانات، وتدريب مصنّف تعلّم آلة.")
    return site.page(f"المعمل الافتراضي — {SUBJECT}", desc, body, 0, "lab",
                     '<script src="assets/lab.js"></script>')


def build_sitemap(site, g):
    unit_items = []
    for u in site.units:
        n = u["unit"]
        subs = "".join(
            f'<div class="sm-sub"><a href="units/unit{n}.html#lesson-{l["code"]}"><span class="t-code">{esc(l["code"])}</span> {esc(l["title"])}</a></div>'
            for l in u["lessons"])
        unit_items.append(
            f'<li><a href="units/unit{n}.html"><b>الوحدة {n}: {esc(u["title"])}</b></a>{subs}</li>')
    exam_links = "".join(
        f'<li><a href="exams.html#unit-{n}"><span class="t-code">{n}</span> نماذج الوحدة {n} (A–D) وكراسة الطالب ودليل المعلم</a></li>'
        for n in range(1, 8))
    term1 = "".join(
        f'<li><a href="glossary.html#unit-{n}"><span class="t-code">{n}</span> مصطلحات الوحدة {n}</a></li>'
        for n in range(1, 8))
    body = f'''<main id="main" class="memo">
<section class="page-hero">
<div class="container">
<nav class="crumbs" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span>/</span><span>خريطة الموقع</span></nav>
<div class="phero-row"><span class="phero-icon">{ico("map")}</span><div>
<h1>خريطة الموقع</h1>
<p>كل صفحات منصة البرمجة والذكاء الاصطناعي في مكان واحد: الصفحات الرئيسية، والوحدات السبع بدروسها الـ23، والمواد الدراسية والامتحانات. اضغط أي عنصر لتنتقل إليه مباشرة.</p>
<div class="chips"><span class="chip">10 صفحات رئيسية</span><span class="chip">7 وحدات</span><span class="chip">23 درسًا</span><span class="chip">{g["total"]} مصطلحًا</span><span class="chip">38 نموذجًا امتحانيًا</span></div>
</div></div>
</div>
</section>
<section class="page-body">
<div class="container">
<div class="sm-svg-wrap">{sitemap_svg()}</div>
<div class="sitemap-cols">
<div class="sm-col"><h3>{ico("home")} الصفحات الرئيسية</h3><ul>
<li><a href="index.html">الصفحة الرئيسية</a></li>
<li><a href="lessons.html">الدروس الـ23 (بحث وتصفية)</a></li>
<li><a href="lab.html">المعمل الافتراضي (5 تجارب)</a></li>
<li><a href="quiz.html">التقييم التفاعلي (إرسال النتيجة على واتساب)</a></li>
<li><a href="glossary.html">قاموس المصطلحات ({g["total"]} مصطلحًا)</a></li>
<li><a href="cards.html">بطاقات المراجعة</a></li>
<li><a href="exams.html">النماذج الامتحانية</a></li>
<li><a href="interactive.html">العرض التفاعلي والطباعة</a></li>
<li><a href="about.html">عن المهندس محمد محمود شاهين</a></li>
<li><a href="index.html#promo">دعوة المصمم وروابطه</a></li>
</ul></div>
<div class="sm-col"><h3>{ico("book")} الوحدات والدروس</h3><ul>{''.join(unit_items)}</ul></div>
<div class="sm-col"><h3>{ico("exam")} المواد والامتحانات</h3><ul>
<li><a href="exams.html"><b>النماذج الامتحانية (28 + 10)</b></a></li>
{exam_links}
<li><a href="exams.html#comprehensive"><span class="t-code">G</span> النماذج الشاملة G1–G10</a></li>
<li><a href="exams/student_exam_papers.html">كراسة الطالب المجمعة</a></li>
<li><a href="exams/teacher_answer_key.html">دليل المعلم المجمع بالمفاتيح</a></li>
<li><a href="cards.html"><b>بطاقات المراجعة (242 بطاقة)</b></a></li>
{term1}
<li><a href="quiz.html"><b>التقييم التفاعلي</b></a></li>
<li><a href="index.html#sources">المصادر والمراجع</a></li>
<li><a href="index.html#teacher">عن المصمم والتواصل</a></li>
</ul></div>
</div>
</div>
</section>
</main>'''
    desc = ("خريطة موقع منصة البرمجة والذكاء الاصطناعي: روابط كل الصفحات والوحدات السبع والدروس الـ23 "
            "والمصطلحات والنماذج الامتحانية والمعمل والتقييم التفاعلي.")
    return site.page(f"خريطة الموقع — {SUBJECT}", desc, body, 0, "sitemap")


def build_sitemap_xml(site):
    urls = [("", "1.0"), ("lessons.html", "0.9"), ("lab.html", "0.9"), ("quiz.html", "0.8"),
            ("glossary.html", "0.8"), ("cards.html", "0.8"), ("exams.html", "0.9"),
            ("interactive.html", "0.7"), ("about.html", "0.7"), ("sitemap.html", "0.5")]
    for u in site.units:
        urls.append((f"units/unit{u['unit']}.html", "0.9"))
    items = "".join(
        f'  <url>\n    <loc>{SITE_ORIGIN}{p}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>{pr}</priority>\n  </url>\n'
        for p, pr in urls)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + items + '</urlset>\n')


def copy_exams():
    dst = os.path.join(DOCS, "exams")
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    os.makedirs(os.path.join(dst, "units"), exist_ok=True)
    files = ["interactive_exam_viewer.html", "student_exam_papers.html", "teacher_answer_key.html", "qa_audit_report.html"]
    for fn in files:
        src = os.path.join(OUT, fn)
        if os.path.exists(src):
            shutil.copyfile(src, os.path.join(dst, fn))
    for fn in sorted(os.listdir(os.path.join(OUT, "units"))):
        if fn.endswith(".html"):
            shutil.copyfile(os.path.join(OUT, "units", fn), os.path.join(dst, "units", fn))
    back_style = ('<style>.site-back{position:fixed;inset-inline-start:14px;bottom:14px;z-index:9999;display:inline-flex;'
                  'align-items:center;gap:6px;background:#1B4C7E;color:#FDFBF2!important;font-family:"Cairo","Segoe UI",Tahoma,sans-serif;'
                  'font-size:13px;font-weight:700;padding:8px 14px;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,.25);'
                  'text-decoration:none}.site-back:hover{background:#163C63}@media print{.site-back{display:none!important}}</style>')
    targets = [(os.path.join(dst, fn), "../exams.html") for fn in files]
    targets += [(os.path.join(dst, "units", fn), "../../exams.html")
                for fn in sorted(os.listdir(os.path.join(dst, "units"))) if fn.endswith(".html")]
    for path, href in targets:
        if not os.path.exists(path):
            continue
        h = read(path)
        link = f'{back_style}<a class="site-back" href="{href}" target="_top">← صفحة النماذج</a>'
        if "</body>" in h:
            h = h.replace("</body>", link + "</body>", 1)
        else:
            h += link
        write(path, h)
    write(os.path.join(DOCS, ".nojekyll"), "")
    return len(targets)


def main():
    os.makedirs(DOCS, exist_ok=True)
    g = parse_glossary()
    site = Site()
    site.pm = parse_parmaga()
    site.gloss_lessons = g["lessons"]
    for u in site.units:
        for l in u["lessons"]:
            site.questions[l["code"]] = lesson_question(l["code"])
    rep = load_reports()
    bank = build_quiz_bank()
    site.stats = {
        "terms": g["total"],
        "lessons": sum(len(u["lessons"]) for u in site.units),
        "units": len(site.units),
        "extra_pages": sum(len(v["pages"]) for v in site.pm.values()),
        "extra_chars": sum(v["chars"] for v in site.pm.values()),
        "extra_lessons": len(site.pm),
        "audio_files": sum(len(v["audio"]["ar"]) + len(v["audio"]["en"]) for v in site.pm.values() if v.get("audio")),
        "quiz_items": len(bank),
    }
    write(os.path.join(DOCS, "index.html"), build_home(site, g))
    write(os.path.join(DOCS, "lessons.html"), build_lessons(site, g))
    for u in site.units:
        n = u["unit"]
        write(os.path.join(DOCS, "units", f"unit{n}.html"), build_unit(site, u, g))
    write(os.path.join(DOCS, "glossary.html"), build_glossary(site, g))
    write(os.path.join(DOCS, "cards.html"), build_cards(site, g))
    write(os.path.join(DOCS, "exams.html"), build_exams(site, rep))
    write(os.path.join(DOCS, "interactive.html"), build_interactive(site, rep))
    write(os.path.join(DOCS, "about.html"), build_about(site, rep))
    write(os.path.join(DOCS, "quiz.html"), build_quiz(site, g, bank))
    write(os.path.join(DOCS, "lab.html"), build_lab(site))
    write(os.path.join(DOCS, "sitemap.html"), build_sitemap(site, g))
    write(os.path.join(DOCS, "sitemap.xml"), build_sitemap_xml(site))
    copied = copy_exams()
    print("site built ->", DOCS)
    print("units:", len(site.units), "| lessons:", site.stats["lessons"], "| terms:", g["total"],
          "| extra pages:", site.stats["extra_pages"], "in", site.stats["extra_lessons"], "lessons",
          "| extra chars:", site.stats["extra_chars"], "| audio files:", site.stats["audio_files"],
          "| quiz items:", site.stats["quiz_items"], "| exam files copied:", copied)


if __name__ == "__main__":
    main()
