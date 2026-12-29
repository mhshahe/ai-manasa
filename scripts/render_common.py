# -*- coding: utf-8 -*-
"""Shared HTML shell and helpers for the three deliverable documents."""
import html, json, os
from common import load_units, matching_layout, LETTERS, OUT, ROOT

SUBJECT = "البرمجة والذكاء الاصطناعي"
GRADE = "الصف الثاني الثانوي — البكالوريا المصرية"
TERM_LABEL = {1: "الترم الأول", 2: "الترم الأول", 3: "الترم الأول", 4: "الترم الأول",
              5: "الترم الثاني", 6: "الترم الثاني", 7: "الترم الثاني"}

CSS = """
@page { size: A4; margin: 14mm 13mm 15mm 13mm; }
* { box-sizing: border-box; }
body { direction: rtl; font-family: "Noto Naskh Arabic","Amiri","Traditional Arabic","Segoe UI",Tahoma,sans-serif;
       color:#14213d; background:#f4f1ea; margin:0; font-size: 12.2pt; line-height: 1.85; }
.page { background:#fff; max-width: 820px; margin: 0 auto 14px; padding: 26px 30px 34px; box-shadow: 0 1px 5px rgba(0,0,0,.12); }
.cover { text-align:center; padding-top: 34vh; min-height: 92vh; }
.cover h1 { font-size: 30pt; margin: 0 0 8px; color:#0b3d2e; }
.cover h2 { font-size: 17pt; margin: 4px 0; font-weight: 600; }
.cover .badge { display:inline-block; margin-top: 18px; padding: 8px 22px; border: 2px solid #0b3d2e; border-radius: 30px; font-size: 14pt; }
.cover .small { color:#555; margin-top: 26px; font-size: 11pt; }
.unit-head { border-bottom: 3px double #0b3d2e; padding-bottom: 8px; margin-bottom: 14px; }
.unit-head h1 { font-size: 20pt; margin: 0; color:#0b3d2e; }
.unit-head .meta { color:#444; font-size: 10.5pt; }
.form-head { display:flex; justify-content:space-between; align-items:center; background:#0b3d2e; color:#fff; padding: 8px 14px; border-radius: 6px; margin: 26px 0 10px; }
.form-head h2 { margin:0; font-size: 15pt; }
.form-head .tag { background:#fff; color:#0b3d2e; font-weight:700; padding: 2px 12px; border-radius: 20px; font-size: 11pt; }
.instructions { border:1px dashed #0b3d2e; background:#f2f8f5; padding: 8px 14px; border-radius: 6px; font-size: 10.5pt; margin-bottom: 10px; }
.instructions b { color:#0b3d2e; }
h3.q { background:#eef4f1; border-right: 5px solid #0b3d2e; padding: 5px 10px; margin: 16px 0 8px; font-size: 13pt; }
h3.q small { color:#333; font-weight:400; font-size: 10.5pt; }
ol.items { margin: 0; padding-right: 20px; }
ol.items > li { margin-bottom: 9px; break-inside: avoid; }
.stem { font-weight: 600; }
.opts { list-style: none; padding: 0; margin: 3px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2px 16px; }
.opts li { padding: 1px 0; }
.opts .ltr { display:inline-block; min-width: 20px; font-weight: 700; color:#0b3d2e; }
table { border-collapse: collapse; width: 100%; margin: 6px 0 12px; font-size: 10.8pt; }
th, td { border: 1px solid #9fb3ab; padding: 5px 7px; vertical-align: top; }
th { background:#e7efec; color:#0b3d2e; }
tr { break-inside: avoid; }
table.match td { height: 30px; }
table.match .num { width: 26px; text-align:center; font-weight:700; color:#0b3d2e; }
.tf-line { display:flex; justify-content:space-between; gap: 10px; }
.tf-box { white-space: nowrap; color:#444; }
.blank { display:inline-block; min-width: 110px; border-bottom: 1.5px dotted #14213d; }
.answer-lines { border:1px solid #c9d6d1; border-radius: 4px; height: 62px; margin: 4px 0 2px; background: repeating-linear-gradient(#fff 0 26px,#e6eeeb 26px 27px); }
.answer-lines.short { height: 40px; }
.case-box { border: 1px solid #0b3d2e; border-radius: 6px; padding: 8px 12px; background:#fbfdfc; }
.case-box .title { font-weight: 700; color:#0b3d2e; }
.footer { text-align:center; color:#777; font-size: 9.5pt; border-top: 1px solid #ccc; margin-top: 20px; padding-top: 6px; }
.pagebreak { page-break-before: always; }
.small { font-size: 10pt; }
.ok { color:#0b6b3a; font-weight:700; }
.bad { color:#a4161a; font-weight:700; }
.key-tag { display:inline-block; background:#0b3d2e; color:#fff; border-radius: 4px; padding: 0 7px; font-weight:700; }
.model { background:#f7f9f4; border-right: 3px solid #8aa89c; padding: 4px 8px; margin: 3px 0; font-size: 10.3pt; }
table.rubric td:last-child { text-align:center; width: 44px; }
.toc { columns: 2; column-gap: 26px; font-size: 10.5pt; }
.toc div { break-inside: avoid; margin-bottom: 3px; }
@media print { body { background:#fff; } .page { box-shadow:none; margin:0; max-width:none; padding:0; } .form-head { -webkit-print-color-adjust: exact; print-color-adjust: exact; } th { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
"""

def esc(s):
    return html.escape(str(s), quote=False)

def doc(title, body):
    return ("<!DOCTYPE html><html lang='ar' dir='rtl'><head><meta charset='utf-8'>"
            f"<meta name='viewport' content='width=device-width, initial-scale=1'><title>{esc(title)}</title>"
            f"<style>{CSS}</style></head><body>{body}</body></html>")

def cover(title, subtitle, extra=""):
    return (f"<section class='page cover'><h1>{esc(title)}</h1><h2>{esc(SUBJECT)}</h2>"
            f"<h2>{esc(GRADE)}</h2><div class='badge'>{esc(subtitle)}</div>"
            f"<div class='small'>{extra}</div></section>")

def fill_blank(text):
    return esc(text).replace(".........", "<span class='blank'></span>")

def opts_html(opts):
    lis = "".join(f"<li><span class='ltr'>{LETTERS[i]}</span> {esc(o)}</li>" for i, o in enumerate(opts))
    return f"<ul class='opts'>{lis}</ul>"

def matching_arrays(u, form):
    arr, key, distract = matching_layout(u["unit"], form["id"], form["matching"])
    return arr, key, distract
