#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build local content for the web platform (web/) from the local sources.

Reads:
  data/unit*.json                    unit metadata + question forms
  src/site/dars-bermaga-*.html       lesson explanations (local copies)
  src/site/parmaga/t1-c*-l*.html     interactive explanation pages + audio.json
  src/site/mostalahat-bermaga.html   glossary

Writes:
  web/public/learn/interactive/<code>/pages/page-00N.svg
  web/public/learn/interactive/<code>/audio/page-00N-<lang>.m4a
  web/public/fonts/*.woff2, web/public/brand/*
  web/src/generated/lessons/<code>.json
  web/src/generated/lessons.ts
  web/src/generated/glossary.json

Run:  python3 scripts/build_platform.py [--skip-download]
"""
import concurrent.futures
import glob
import json
import os
import re
import shutil
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build_site import article_html, parse_glossary, plain, wrap_tables  # noqa: E402

ROOT = os.path.dirname(HERE)
SRC_SITE = os.path.join(ROOT, "src", "site")
PARMAGA = os.path.join(SRC_SITE, "parmaga")
DOCS = os.path.join(ROOT, "docs")
WEB = os.path.join(ROOT, "web")
PUB = os.path.join(WEB, "public")
GEN = os.path.join(WEB, "src", "generated")
REMOTE = "https://parmaga.com"
SKIP_DOWNLOAD = "--skip-download" in sys.argv

BRAND_RE = re.compile(r"elbakalorya|parmaga|mhshahe|عمرو\s*عبد\s*السلام", re.I)


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(content)


def strip_links(a):
    """Remove every anchor tag (keep its text) so no external link remains."""
    return re.sub(r"(?is)</?a\b[^>]*>", "", a)


def clean_lesson(raw):
    a = article_html(raw)
    a = re.split(r'<nav class="ebc-lesson-nav"', a)[0]
    a = re.split(r'<div class="verified"', a)[0]
    # جدول بيانات الكتاب في أول الدرس (نعرضه في رأس الدرس بدلًا منه)
    m = re.search(
        r'(?is)<figure class="wp-block-table">\s*<table>.*?في الكتاب العربي.*?</table>\s*</figure>',
        a,
    )
    if m:
        a = a[: m.start()] + a[m.end():]
    a = strip_links(a)
    a = re.sub(r"(?is)<(script|style|iframe|form|img)[^>]*>.*?</\1>", "", a)
    a = re.sub(r"(?is)<img[^>]*>", "", a)
    a = re.sub(r"(?is)<p>\s*</p>", "", a)
    a = wrap_tables(a)
    a = BRAND_RE.sub("", a)
    return a.strip()


def load_forms():
    """Collect quiz questions per lesson code from data/unit*.json."""
    quiz = {}
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "unit*.json"))):
        u = json.loads(read(p))
        for form in u.get("forms", []):
            for q in form.get("mcq", []):
                code = q.get("lesson")
                if not code:
                    continue
                bucket = quiz.setdefault(code, {"mcq": [], "tf": [], "fill": [], "essay": []})
                if q["stem"] not in {x["stem"] for x in bucket["mcq"]}:
                    bucket["mcq"].append({
                        "stem": q["stem"],
                        "options": q["options"],
                        "answer": q["answer"],
                        "explain": q.get("explain", ""),
                    })
            for q in form.get("tf", []):
                code = q.get("lesson")
                if not code:
                    continue
                bucket = quiz.setdefault(code, {"mcq": [], "tf": [], "fill": [], "essay": []})
                if q["text"] not in {x["text"] for x in bucket["tf"]}:
                    bucket["tf"].append({
                        "text": q["text"],
                        "answer": bool(q["answer"]),
                        "correction": q.get("correction", ""),
                    })
            for q in form.get("fill", []):
                code = q.get("lesson")
                if not code:
                    continue
                bucket = quiz.setdefault(code, {"mcq": [], "tf": [], "fill": [], "essay": []})
                if q["text"] not in {x["text"] for x in bucket["fill"]}:
                    bucket["fill"].append({"text": q["text"], "answer": q["answer"]})
            for q in form.get("essay", []):
                code = q.get("lesson")
                if not code:
                    continue
                bucket = quiz.setdefault(code, {"mcq": [], "tf": [], "fill": [], "essay": []})
                if q["prompt"] not in {x["prompt"] for x in bucket["essay"]}:
                    bucket["essay"].append({"prompt": q["prompt"], "model": q.get("model", "")})
    return quiz


EL_RE = re.compile(r'(?is)<(h3|p)\s+lang="(ar|en)"[^>]*>(.*?)</\1>')
TAG_RE = re.compile(r"(?is)<[^>]+>")


def split_transcript(body):
    """Split one page transcript into Arabic and English HTML."""
    ar, en, covered = [], [], []
    for m in EL_RE.finditer(body):
        tag, lang, inner = m.group(1), m.group(2), m.group(3).strip()
        covered.append(inner)
        (ar if lang == "ar" else en).append(f"<{tag}>{inner}</{tag}>")
    return "".join(ar), "".join(en), " ".join(TAG_RE.sub(" ", " ".join(covered)))


def fetch(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 400:
        return True
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    tmp = dest + ".part"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        if len(data) < 400:
            return False
        with open(tmp, "wb") as fh:
            fh.write(data)
        os.replace(tmp, dest)
        return True
    except Exception as e:  # noqa: BLE001
        print("  ! download failed:", url, e)
        return False


def build_interactive():
    audio = json.loads(read(os.path.join(PARMAGA, "audio.json")))
    out = {}
    jobs = []
    for path in sorted(glob.glob(os.path.join(PARMAGA, "t1-c*-l*.html"))):
        fn = os.path.basename(path)
        m = re.match(r"t1-c(\d)-l(\d)\.html", fn)
        if not m:
            continue
        code = f"{m.group(1)}-{m.group(2)}"
        raw = read(path)
        pages = []
        for pm in re.finditer(
            r'(?s)<li class="lesson-page"[^>]*data-page-index="(\d+)"[^>]*>(.*?)</li>', raw
        ):
            no = int(pm.group(1))
            inner = pm.group(2)
            im = re.search(
                r'<img class="lesson-page-image"[^>]*src="([^"]+)"[^>]*alt="([^"]*)"', inner
            )
            tm = re.search(r'(?s)<div class="transcript-body">(.*?)</div>', inner)
            if not im or not tm:
                print("  ! page incomplete", code, no)
                continue
            src, alt = im.group(1), im.group(2)
            fname = f"page-{no:03d}.svg"
            local_rel = f"/learn/interactive/{code}/pages/{fname}"
            jobs.append((REMOTE + src, os.path.join(PUB, "learn", "interactive", code, "pages", fname)))
            ar_html, en_html, cov = split_transcript(tm.group(1))
            # check text coverage
            body_text = re.sub(r"\s+", " ", TAG_RE.sub(" ", tm.group(1))).strip()
            cov_text = re.sub(r"\s+", " ", TAG_RE.sub(" ", cov)).strip()
            if len(cov_text) < len(body_text) * 0.9:
                print("  ! low transcript coverage", code, no, len(cov_text), len(body_text))
            page = {
                "no": no,
                "title": alt or f"الصفحة {no}",
                "image": local_rel,
                "arHtml": ar_html,
                "enHtml": en_html,
            }
            a = audio.get(code) or {}
            base = a.get("base", "")
            ver = a.get("ver", "")
            for lang in ("ar", "en"):
                if no in a.get(lang, []):
                    afname = f"page-{no:03d}-{lang}.m4a"
                    # base starts with /assets/... and ends with /
                    rel = "/learn/interactive/" + code + "/audio/" + afname
                    jobs.append(
                        (
                            REMOTE + base + afname + (f"?v={ver}" if ver else ""),
                            os.path.join(PUB, "learn", "interactive", code, "audio", afname),
                        )
                    )
                    page["audioAr" if lang == "ar" else "audioEn"] = rel
            pages.append(page)
        out[code] = {"pages": pages, "audioCount": sum(1 for _ in pages)}
    if not SKIP_DOWNLOAD:
        print(f"Downloading {len(jobs)} files ...")
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
            futs = {ex.submit(fetch, u, d): (u, d) for u, d in jobs}
            for fut in concurrent.futures.as_completed(futs):
                if fut.result():
                    done += 1
        print(f"  downloaded/verified {done}/{len(jobs)} files")
    return out


def build_glossary():
    g = parse_glossary()
    terms = []
    for un, ud in sorted(g["units"].items(), key=lambda x: int(x[0])):
        for les in ud["lessons"]:
            for t in les["terms"]:
                mean = strip_links(wrap_tables(t["mean"]))
                mean = BRAND_RE.sub("", mean)
                terms.append({
                    "unit": int(un),
                    "lesson": les["code"],
                    "ar": plain(t["ar"]),
                    "en": plain(t["en"]),
                    "mean": mean.strip(),
                    "search": plain(t["mean"]).lower(),
                })
    extra = strip_links(wrap_tables(g.get("extra", "")))
    extra = BRAND_RE.sub("", extra)
    return {"total": len(terms), "terms": terms, "extraHtml": extra}


def main():
    # 1) brand assets
    os.makedirs(os.path.join(PUB, "fonts"), exist_ok=True)
    for f in ("cairo-arabic.woff2", "cairo-latin.woff2"):
        shutil.copyfile(os.path.join(DOCS, "assets", "fonts", f), os.path.join(PUB, "fonts", f))
    os.makedirs(os.path.join(PUB, "brand"), exist_ok=True)
    shutil.copyfile(
        os.path.join(DOCS, "assets", "img", "logo.svg"), os.path.join(PUB, "brand", "logo.svg")
    )
    photo = os.path.join(PUB, "brand", "portrait.webp")
    if not os.path.exists(photo):
        shutil.copyfile(
            os.path.join(DOCS, "assets", "img", "people", "shahin-portrait.webp"), photo
        )

    # 2) interactive explanation (term 1) — local pages + audio
    interactive = build_interactive()

    # 3) quiz per lesson
    quiz = load_forms()

    # 4) lessons
    units_meta = []
    problems = []
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "unit*.json"))):
        units_meta.append(json.loads(read(p)))

    lesson_index = {}
    os.makedirs(os.path.join(GEN, "lessons"), exist_ok=True)
    for u in units_meta:
        for les in u["lessons"]:
            code = les["code"]
            raw = read(os.path.join(SRC_SITE, f"dars-bermaga-{code}.html"))
            expl = clean_lesson(raw)
            if BRAND_RE.search(expl):
                problems.append(f"brand text in {code}")
            urls = re.findall(r"https?://[^\s\"'<>]+", expl)
            if urls:
                problems.append(f"urls in {code}: {urls[:3]}")
            inter = interactive.get(code)
            doc = {
                "code": code,
                "unit": u["unit"],
                "title": les["title"],
                "bookPages": les.get("book_pages", ""),
                "explanationHtml": expl,
                "interactive": inter,
                "quiz": quiz.get(code, {"mcq": [], "tf": [], "fill": [], "essay": []}),
            }
            write(os.path.join(GEN, "lessons", f"{code}.json"), json.dumps(doc, ensure_ascii=False, indent=1))
            lesson_index[code] = {
                "interactivePages": len(inter["pages"]) if inter else 0,
                "explanationChars": len(plain(expl)),
                "quizCount": sum(len(v) for v in doc["quiz"].values()),
            }

    # 5) generated TS index
    lines = [
        "// AUTO-GENERATED by scripts/build_platform.py — do not edit by hand.",
        "",
    ]
    for code in sorted(lesson_index, key=lambda c: tuple(int(x) for x in c.split("-"))):
        var = "l_" + code.replace("-", "_")
        lines.append(f'import {var} from "./lessons/{code}.json";')
    lines += [
        "",
        "export type InteractivePage = {",
        "  no: number;",
        "  title: string;",
        "  image: string;",
        "  arHtml: string;",
        "  enHtml: string;",
        "  audioAr?: string;",
        "  audioEn?: string;",
        "};",
        "",
        "export type McqQuestion = { stem: string; options: string[]; answer: number; explain: string };",
        "export type TfQuestion = { text: string; answer: boolean; correction: string };",
        "export type FillQuestion = { text: string; answer: string };",
        "export type EssayQuestion = { prompt: string; model: string };",
        "export type LessonQuiz = { mcq: McqQuestion[]; tf: TfQuestion[]; fill: FillQuestion[]; essay: EssayQuestion[] };",
        "",
        "export type LessonContent = {",
        "  code: string;",
        "  unit: number;",
        "  title: string;",
        "  bookPages: string;",
        "  explanationHtml: string;",
        "  interactive: { pages: InteractivePage[] } | null;",
        "  quiz: LessonQuiz;",
        "};",
        "",
        "export const LESSON_CONTENT: Record<string, LessonContent> = {",
    ]
    for code in sorted(lesson_index, key=lambda c: tuple(int(x) for x in c.split("-"))):
        var = "l_" + code.replace("-", "_")
        lines.append(f'  "{code}": {var} as unknown as LessonContent,')
    lines += ["};", "", "export function getLessonContent(code: string): LessonContent | null {", "  return LESSON_CONTENT[code] ?? null;", "}", ""]
    write(os.path.join(GEN, "lessons.ts"), "\n".join(lines))

    # 6) glossary
    g = build_glossary()
    write(os.path.join(GEN, "glossary.json"), json.dumps(g, ensure_ascii=False, indent=1))

    print("Lessons:", len(lesson_index), "| interactive lessons:", len(interactive))
    print("Interactive pages:", sum(v["interactivePages"] for v in lesson_index.values()))
    print("Explanation chars:", sum(v["explanationChars"] for v in lesson_index.values()))
    print("Questions:", sum(v["quizCount"] for v in lesson_index.values()))
    print("Glossary terms:", g["total"])
    if problems:
        print("PROBLEMS:")
        for x in problems:
            print("  -", x)
    else:
        print("Clean: no brand text or URLs in lesson content.")


if __name__ == "__main__":
    main()
