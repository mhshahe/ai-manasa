#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Add the term-2 interactive explanation (units 5–7) to the web platform.

Source: the term-2-site ZIP (HTML lessons with window.LESSON data + SVG pages + MP3 audio).

For every lesson 5-1 … 7-3 it:
  1. copies page SVGs and ar/en MP3 audio to web/public/learn/interactive/<code>/
  2. fills "interactive.pages" in web/src/generated/lessons/<code>.json
     (explanationHtml, quiz and all other fields are kept untouched)
  3. adds "captionsAr" / "captionsEn" (timed lines from audio/timeline-*.json)
     so the viewer shows captions synced with the audio

Run:  python3 scripts/add_term2_interactive.py [path/to/term-2-site.zip]
"""
import html
import json
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
PUB = os.path.join(WEB, "public", "learn", "interactive")
GEN = os.path.join(WEB, "src", "generated", "lessons")
DEFAULT_ZIP = os.path.join(
    ROOT,
    ".cloud-attachments",
    "6594d2ce20ade81d04f8a8bd68ff08593413a24bbcda2e1ee592a799b4798b3b.zip",
)

LESSONS = {
    "5-1": 5, "5-2": 5, "5-3": 5,
    "6-1": 6, "6-2": 6, "6-3": 6,
    "7-1": 7, "7-2": 7, "7-3": 7,
}


def esc(s: str) -> str:
    return html.escape(s.strip(), quote=True)


def build(zip_path: str) -> None:
    zf = zipfile.ZipFile(zip_path)
    names = set(zf.namelist())
    total_pages = total_audio = 0
    report = []

    for code, unit in LESSONS.items():
        lesson_html = f"term-2-site/term-2/unit-{unit}/lesson-{code}/index.html"
        raw = zf.read(lesson_html).decode("utf-8")
        m = re.search(r"window\.LESSON = (\{.*?\});\s*</script>", raw, re.S)
        if not m:
            raise SystemExit(f"LESSON data not found in {lesson_html}")
        data = json.loads(m.group(1))

        asset_base = f"term-2-site/assets/lessons/unit-{unit}/lesson-{code}/"
        pub_dir = os.path.join(PUB, code)
        pages_dir = os.path.join(pub_dir, "pages")
        audio_dir = os.path.join(pub_dir, "audio")
        os.makedirs(pages_dir, exist_ok=True)
        os.makedirs(audio_dir, exist_ok=True)

        timelines = {}
        for tl_lang in ("ar", "en"):
            tl_path = asset_base + f"audio/timeline-{tl_lang}.json"
            timelines[tl_lang] = (
                json.loads(zf.read(tl_path).decode("utf-8")).get("pages", {})
                if tl_path in names
                else {}
            )

        pages = []
        audio_count = 0
        for i, pg in enumerate(data["pages"], start=1):
            no = i
            svg_name = f"page-{no:03d}.svg"
            src_svg = asset_base + svg_name
            if src_svg not in names:
                raise SystemExit(f"missing {src_svg}")
            with open(os.path.join(pages_dir, svg_name), "wb") as fh:
                fh.write(zf.read(src_svg))

            title_ar = pg.get("titleAr", "").strip() or f"الصفحة {no}"
            title_en = pg.get("titleEn", "").strip() or title_ar
            ar_html = f"<h3>{esc(title_ar)}</h3>"
            en_html = f"<h3>{esc(title_en)}</h3>"
            for ln in pg.get("lines", []):
                ar = (ln.get("ar") or "").strip()
                en = (ln.get("en") or "").strip()
                if ar:
                    ar_html += f"<p>{esc(ar)}</p>"
                if en:
                    en_html += f"<p>{esc(en)}</p>"

            page = {
                "no": no,
                "title": title_ar,
                "image": f"/learn/interactive/{code}/pages/{svg_name}",
                "arHtml": ar_html,
                "enHtml": en_html,
            }
            for lang, key, cap_key in (
                ("ar", "audioAr", "captionsAr"),
                ("en", "audioEn", "captionsEn"),
            ):
                mp3_name = f"page-{no:03d}-{lang}.mp3"
                src_mp3 = asset_base + "audio/" + mp3_name
                if src_mp3 in names:
                    with open(os.path.join(audio_dir, mp3_name), "wb") as fh:
                        fh.write(zf.read(src_mp3))
                    page[key] = f"/learn/interactive/{code}/audio/{mp3_name}"
                    audio_count += 1

                tl = timelines[lang].get(str(no))
                texts = [
                    (ln.get(lang) or "").strip()
                    for ln in pg.get("lines", [])
                    if (ln.get(lang) or "").strip()
                ]
                if tl and tl.get("lines") and len(tl["lines"]) == len(texts):
                    page[cap_key] = [
                        {"start": round(float(w[0]), 2), "end": round(float(w[1]), 2), "text": txt}
                        for w, txt in zip(tl["lines"], texts)
                    ]
                elif tl and tl.get("lines"):
                    raise SystemExit(
                        f"timeline/text mismatch in {code} page {no} ({lang}): "
                        f"{len(tl['lines'])} vs {len(texts)}"
                    )
            pages.append(page)

        gen_path = os.path.join(GEN, f"{code}.json")
        with open(gen_path, encoding="utf-8") as fh:
            doc = json.load(fh)
        doc["interactive"] = {"pages": pages}
        ordered = {
            "code": doc["code"],
            "unit": doc["unit"],
            "title": doc["title"],
            "bookPages": doc.get("bookPages", ""),
            "explanationHtml": doc["explanationHtml"],
            "interactive": doc["interactive"],
            "quiz": doc["quiz"],
        }
        with open(gen_path, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(ordered, ensure_ascii=False, indent=1))

        total_pages += len(pages)
        total_audio += audio_count
        report.append(f"  {code}: {len(pages)} pages, {audio_count} audio files")

    print("\n".join(report))
    print(f"Done: {len(LESSONS)} lessons, {total_pages} pages, {total_audio} audio files.")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_ZIP)
