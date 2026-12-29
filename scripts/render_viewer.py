# -*- coding: utf-8 -*-
"""Unified interactive viewer + print schedule.

Screen : every question carries its answer (with the model answer for essays/case tasks)
         in a <details> block (hidden until click).
Print  : a JS auto-pagination engine (viewer_print.js + viewer_print.css) packs the
         content into the fewest A4 pages, in fixed framed pages with exact colours:
         keys (including model answers) after each unit's forms and before the next
         unit, then the ten comprehensive forms and their keys, then the QA report.
         "Student copy" mode hides the objective keys and adds the model answers
         inside the printed forms.
Output : output/interactive_exam_viewer.html
"""
import json, os
from common import load_units, OUT, LETTERS
from comp_common import load_comp, comp_layout, COMP_MARKS
from render_common import esc, fill_blank, opts_html, matching_arrays, TERM_LABEL, SUBJECT, GRADE
from render_teacher import form_key

EXTRA_CSS = """
body{background:#eef1ee;}
html{scroll-padding-top:110px;}
.toc-block{background:#fff;border-radius:10px;padding:12px 16px;margin:10px 0 6px;box-shadow:0 1px 5px rgba(0,0,0,.08);}
.wrap{max-width:1000px;margin:0 auto;padding:0 14px 40px;}
.top{background:#0b3d2e;color:#fff;padding:18px 22px;border-radius:0 0 12px 12px;}
.top h1{margin:0 0 4px;font-size:22pt;}
.top p{margin:2px 0;font-size:10.5pt;}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}
.chip{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.35);border-radius:20px;padding:3px 12px;font-size:9.8pt;}
nav.tabs{position:sticky;top:0;z-index:50;background:#fff;border-bottom:2px solid #0b3d2e;padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;box-shadow:0 2px 6px rgba(0,0,0,.08);}
nav.tabs a{color:#0b3d2e;text-decoration:none;border:1px solid #9fb3ab;border-radius:16px;padding:2px 10px;font-size:9.8pt;}
nav.tabs a:hover{background:#e7efec;}
.toolbar{background:#f2f8f5;border:1px dashed #0b3d2e;border-radius:8px;padding:8px 14px;margin:12px 0;display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:10.5pt;}
.toolbar button{background:#0b3d2e;color:#fff;border:0;border-radius:6px;padding:6px 16px;font-family:inherit;font-size:10.5pt;cursor:pointer;}
.unit-block{margin-top:26px;}
.unit-title{background:#0b3d2e;color:#fff;border-radius:8px;padding:10px 16px;margin:0 0 6px;}
.unit-title h2{margin:0;font-size:16pt;}
.unit-title .small{color:#d7e5df;}
.form-block{background:#fff;border-radius:10px;padding:14px 20px 20px;margin:18px 0;box-shadow:0 1px 5px rgba(0,0,0,.10);}
.comp-block .form-block{border-top:5px solid #8a6d1f;}
.q-item{padding:6px 0;border-bottom:1px dotted #d5e0dc;}
.q-item:last-child{border-bottom:0;}
details.ans{margin:6px 0 2px;border:1px solid #b8cfc6;border-radius:8px;background:#f7fbf9;padding:0 10px;}
details.ans summary{cursor:pointer;color:#0b3d2e;font-weight:700;padding:6px 2px;font-size:10.3pt;list-style:none;}
details.ans summary::-webkit-details-marker{display:none;}
details.ans summary::before{content:"💡 "; }
details.ans[open] summary{border-bottom:1px dashed #b8cfc6;}
.ans-body{padding:6px 2px 10px;font-size:10.5pt;}
.ans-body p{margin:4px 0;}
.ans-body table{font-size:10pt;margin:4px 0;}
.ans-body .lbl{display:inline-block;font-weight:700;color:#0b3d2e;min-width:110px;}
.match-ans{margin:0;padding-right:18px;font-size:10.3pt;}
.match-ans li{margin-bottom:3px;}
.print-keys{margin-top:20px;}
.print-only{display:none;}
#qa{margin-top:34px;background:#fff;border-radius:10px;padding:16px 20px;box-shadow:0 1px 5px rgba(0,0,0,.10);}
#qa h2{color:#0b3d2e;}
@media print{
  @page{size:A4;margin:13mm 12mm 14mm 12mm;}
  body{background:#fff!important;font-size:11pt;}
  .wrap{max-width:none;padding:0;margin:0;}
  .screen-only, nav.tabs, .toolbar{display:none!important;}
  .print-only{display:block!important;}
  details.ans{display:none!important;}
  .form-block{box-shadow:none;border-radius:0;padding:0;margin:0;break-before:page;page-break-before:always;}
  .toc-block{box-shadow:none;border-radius:0;padding:0;margin:0 0 8px;break-before:auto;page-break-before:auto;}
  .form-head h2{font-size:15pt;}
  .unit-block{break-before:page;page-break-before:always;}
  .print-keys{break-before:page;page-break-before:always;}
  #qa{box-shadow:none;padding:0;break-before:page;page-break-before:always;}
  .top{border-radius:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .unit-title,.form-head{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .unit-title{break-after:avoid;page-break-after:avoid;}
  h3.q{break-after:avoid;page-break-after:avoid;}
  tr{break-inside:avoid;page-break-inside:avoid;}
  body.student-copy .print-keys{display:none!important;}
  body.student-copy #qa .comp-qa{display:none!important;}
}
"""

def ans(inner):
    return f"<details class='ans'><summary>إظهار الإجابة</summary><div class='ans-body'>{inner}</div></details>"

def lsn(q):
    les = q.get("lessons") or ([q["lesson"]] if q.get("lesson") else [])
    return esc("، ".join(les))

def meta_line(q):
    return f"<p class='small'><span class='lbl'>بلوم:</span>{esc(q.get('bloom',''))} &nbsp;|&nbsp; <span class='lbl'>الدروس:</span>{lsn(q)}</p>"

def matching_table(form, arr):
    h = ["<table class='match'><thead><tr><th colspan='2'>العمود (أ): المفردة</th><th colspan='2'>العمود (ب): البديل</th></tr></thead><tbody>"]
    for i in range(12):
        a_num = f"{i+1}" if i < 10 else ""
        a_term = esc(form["matching"]["pairs"][i]["term"]) if i < 10 else ""
        h.append(f"<tr><td class='num'>{a_num}</td><td>{a_term}</td><td class='num'>{i+1}</td><td>{esc(arr[i])}</td></tr>")
    h.append("</tbody></table>")
    return "".join(h)

def matching_inline(form, key, distract):
    items = "".join(f"<li><b>{i+1}) {esc(p['term'])}</b> ← (<span class='key-tag'>ب-{key[i]+1}</span>) {esc(p['def'])}</li>"
                    for i, p in enumerate(form["matching"]["pairs"]))
    spare = f"<p class='small'>البديلان المشتتان غير المستخدمين: الموضع {distract[0]+1} والموضع {distract[1]+1}.</p>"
    return ans(f"<ol class='match-ans'>{items}</ol>{spare}")

def rubric_table(rubric):
    rows = "".join(f"<tr><td>{esc(c)}</td><td>{m}</td></tr>" for c, m in rubric)
    return f"<table class='rubric'><thead><tr><th>معيار التصحيح</th><th>الدرجة</th></tr></thead><tbody>{rows}<tr><th>المجموع</th><th>{sum(m for _, m in rubric)}</th></tr></tbody></table>"

# ---------------- unit form (student body + inline answers) ----------------
def unit_form_inline(u, form):
    arr, key, distract = matching_arrays(u, form)
    h = [f"<div class='form-head'><h2>نموذج {form['id']}</h2><span class='tag'>50 درجة — 90 دقيقة</span></div>"]
    h.append("<div class='instructions'><b>تعليمات:</b> أجب عن جميع الأسئلة. لكل سؤال اختيار من متعدد إجابة واحدة صحيحة. "
             "اكتب إجابة المطابقة برقم البديل من العمود (ب). صحّح العبارة الخاطئة. اضغط «إظهار الإجابة» بعد المحاولة للمقارنة.</div>")
    h.append("<h3 class='q'>أولًا: الاختيار من متعدد <small>(5 × 2 = 10 درجات)</small></h3>")
    for i, q in enumerate(form["mcq"]):
        idx = q["answer"]
        inner = (f"<p><span class='lbl'>الإجابة الصحيحة:</span><span class='key-tag'>{LETTERS[idx]}</span> {esc(q['options'][idx])}</p>"
                 f"<p><span class='lbl'>التفسير:</span>{esc(q['explain'])}</p>{meta_line(q)}")
        h.append(f"<div class='q-item'><div class='stem'>{i+1}) {esc(q['stem'])}</div>{opts_html(q['options'])}{ans(inner)}</div>")
    h.append("<h3 class='q'>ثانيًا: المطابقة <small>(10 × 1 = 10 درجات — في العمود ب بديلان إضافيان)</small></h3>")
    h.append(matching_table(form, arr) + matching_inline(form, key, distract))
    h.append("<h3 class='q'>ثالثًا: الصواب والخطأ <small>(4 × 1 = 4 درجات مع التصويب)</small></h3>")
    for i, q in enumerate(form["tf"]):
        verdict = "صواب ✓" if q["answer"] else "خطأ ✗"
        inner = f"<p><span class='lbl'>الحكم:</span><b>{verdict}</b></p><p><span class='lbl'>التصويب/التعليل:</span>{esc(q['correction'])}</p>{meta_line(q)}"
        h.append(f"<div class='q-item'><div>{i+1}) {esc(q['text'])} <span class='small'>(صواب ☐ / خطأ ☐)</span></div>{ans(inner)}</div>")
    h.append("<h3 class='q'>رابعًا: ملء الفراغ <small>(4 × 1 = 4 درجات)</small></h3>")
    for i, q in enumerate(form["fill"]):
        inner = f"<p><span class='lbl'>الإجابة:</span><b>{esc(q['answer'])}</b></p>{meta_line(q)}"
        h.append(f"<div class='q-item'><div>{i+1}) {fill_blank(q['text'])}</div>{ans(inner)}</div>")
    h.append("<h3 class='q'>خامسًا: المقالي القصير <small>(سؤالان × 5 = 10 درجات)</small></h3>")
    for i, q in enumerate(form["essay"]):
        model = f"<div class='model'><b>الإجابة النموذجية:</b> {esc(q['model'])}</div>" if q.get("model") else ""
        inner = model + rubric_table(q["rubric"]) + meta_line(q)
        h.append(f"<div class='q-item essay-q'><div><b>{i+1})</b> {esc(q['prompt'])}</div>{ans(inner)}</div>")
    c = form["case"]
    h.append("<h3 class='q'>سادسًا: دراسة الحالة <small>(12 درجة — فكّر كمهندس: ابحث ثم قرّر)</small></h3>")
    h.append(f"<div class='case-box'><div class='title'>{esc(c['title'])}</div><p>{esc(c['scenario'])}</p></div>")
    for j, t in enumerate(c["tasks"]):
        inner = f"<div class='model'><b>الإجابة النموذجية:</b> {esc(t['model'])}</div>" + rubric_table(t["criteria"])
        h.append(f"<div class='q-item essay-q'><div><b>المهمة {j+1}:</b> {esc(t['q'])} <span class='small'>({t['marks']} درجات)</span></div>{ans(inner)}</div>")
    return "".join(h)

# ---------------- comprehensive form ----------------
def comp_question_meta(q):
    return meta_line(q)

def comp_form_inline(form):
    arr, key, distract = comp_layout(form)
    h = [f"<div class='form-head'><h2>نموذج {form['id']} — {esc(form['title'])}</h2><span class='tag'>100 درجة — 180 دقيقة</span></div>"]
    h.append(f"<p class='small'><b>محور الامتحان:</b> {esc(form.get('theme',''))} &nbsp;|&nbsp; نموذج شامل يغطي الترمين معًا (الوحدات 1–7)، وأسئلته مركّبة بين الوحدات.</p>")
    h.append("<div class='instructions'><b>تعليمات:</b> أجب عن جميع الأسئلة. الدرجة الكلية 100: اختيار من متعدد 10×3=30، مطابقة 10×1=10، صواب وخطأ 5×2=10، ملء فراغ 5×2=10، مقالي 2×10=20، دراسة حالة 20. اضغط «إظهار الإجابة» بعد المحاولة.</div>")
    h.append("<h3 class='q'>أولًا: الاختيار من متعدد <small>(10 أسئلة × 3 درجات = 30 درجة)</small></h3>")
    for i, q in enumerate(form["mcq"]):
        idx = q["answer"]
        inner = (f"<p><span class='lbl'>الإجابة الصحيحة:</span><span class='key-tag'>{LETTERS[idx]}</span> {esc(q['options'][idx])}</p>"
                 f"<p><span class='lbl'>التفسير:</span>{esc(q['explain'])}</p>{comp_question_meta(q)}")
        h.append(f"<div class='q-item'><div class='stem'>{i+1}) {esc(q['stem'])}</div>{opts_html(q['options'])}{ans(inner)}</div>")
    h.append("<h3 class='q'>ثانيًا: المطابقة <small>(10 مفردات × درجة = 10 درجات — في العمود ب بديلان إضافيان)</small></h3>")
    h.append(matching_table(form, arr) + matching_inline(form, key, distract))
    h.append("<h3 class='q'>ثالثًا: الصواب والخطأ مع التصويب <small>(5 عبارات × 2 = 10 درجات)</small></h3>")
    for i, q in enumerate(form["tf"]):
        verdict = "صواب ✓" if q["answer"] else "خطأ ✗"
        inner = f"<p><span class='lbl'>الحكم:</span><b>{verdict}</b></p><p><span class='lbl'>التصويب/التعليل:</span>{esc(q['correction'])}</p>{comp_question_meta(q)}"
        h.append(f"<div class='q-item'><div>{i+1}) {esc(q['text'])} <span class='small'>(صواب ☐ / خطأ ☐)</span></div>{ans(inner)}</div>")
    h.append("<h3 class='q'>رابعًا: ملء الفراغ <small>(5 بنود × 2 = 10 درجات)</small></h3>")
    for i, q in enumerate(form["fill"]):
        inner = f"<p><span class='lbl'>الإجابة:</span><b>{esc(q['answer'])}</b></p>{comp_question_meta(q)}"
        h.append(f"<div class='q-item'><div>{i+1}) {fill_blank(q['text'])}</div>{ans(inner)}</div>")
    h.append("<h3 class='q'>خامسًا: الأسئلة المقالية <small>(سؤالان × 10 = 20 درجة)</small></h3>")
    for i, q in enumerate(form["essay"]):
        inner = f"<div class='model'><b>الإجابة النموذجية:</b> {esc(q['model'])}</div>" + rubric_table(q["rubric"]) + comp_question_meta(q)
        h.append(f"<div class='q-item essay-q'><div><b>{i+1})</b> {esc(q['prompt'])}</div>{ans(inner)}</div>")
    c = form["case"]
    h.append("<h3 class='q'>سادسًا: دراسة الحالة <small>(20 درجة — 4 مهام × 5: تشخيص، قرار، تبرير، ربط)</small></h3>")
    h.append(f"<div class='case-box'><div class='title'>{esc(c['title'])}</div><p>{esc(c['scenario'])}</p></div>")
    for j, t in enumerate(c["tasks"]):
        inner = f"<div class='model'><b>الإجابة النموذجية:</b> {esc(t['model'])}</div>" + rubric_table(t["criteria"])
        h.append(f"<div class='q-item essay-q'><div><b>المهمة {j+1}:</b> {esc(t['q'])} <span class='small'>({t['marks']} درجات)</span></div>{ans(inner)}</div>")
    return "".join(h)

def comp_key(form):
    arr, key, distract = comp_layout(form)
    h = [f"<div class='form-head'><h2>مفتاح نموذج {form['id']} — {esc(form['title'])}</h2><span class='tag'>100 درجة</span></div>"]
    h.append("<h3 class='q'>أولًا: مفتاح الاختيار من متعدد — مفتاح تفسيري <small>(3 درجات لكل سؤال)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>#</th><th style='width:44px'>الإجابة</th><th>نص الخيار الصحيح</th><th>التفسير العلمي المسبب</th></tr></thead><tbody>")
    for i, q in enumerate(form["mcq"]):
        idx = q["answer"]
        h.append(f"<tr><td>{i+1}</td><td><span class='key-tag'>{LETTERS[idx]}</span></td><td>{esc(q['options'][idx])}</td><td>{esc(q['explain'])}</td></tr>")
    h.append("</tbody></table>")
    h.append("<h3 class='q'>ثانيًا: مفتاح المطابقة <small>(10 × 1 درجة — الموضع الصحيح ≠ رقم الصف)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>صف (أ)</th><th>المفردة</th><th style='width:60px'>البديل (ب)</th><th>نص البديل الصحيح</th><th style='width:90px'>التحقق</th></tr></thead><tbody>")
    for i, p in enumerate(form["matching"]["pairs"]):
        pos = key[i] + 1
        h.append(f"<tr><td>{i+1}</td><td>{esc(p['term'])}</td><td><span class='key-tag'>{pos}</span></td><td>{esc(p['def'])}</td><td class='ok'>{pos} ≠ {i+1} ✓</td></tr>")
    h.append("</tbody></table>")
    h.append(f"<p class='small'>البديلان المشتتان (لا يُستخدمان): الموضع {distract[0]+1} — {esc(arr[distract[0]])} ؛ الموضع {distract[1]+1} — {esc(arr[distract[1]])}.</p>")
    h.append("<h3 class='q'>ثالثًا: الصواب والخطأ <small>(5 × 2 = 10 درجات)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>#</th><th>العبارة</th><th style='width:64px'>الحكم</th><th>التصويب/التعليل المعتمد</th></tr></thead><tbody>")
    for i, q in enumerate(form["tf"]):
        verdict = "<span class='ok'>صواب</span>" if q["answer"] else "<span class='bad'>خطأ</span>"
        h.append(f"<tr><td>{i+1}</td><td>{esc(q['text'])}</td><td>{verdict}</td><td>{esc(q['correction'])}</td></tr>")
    h.append("</tbody></table>")
    h.append("<h3 class='q'>رابعًا: ملء الفراغ <small>(5 × 2 = 10 درجات)</small></h3><table><thead><tr><th style='width:34px'>#</th><th>النص المكتمل</th></tr></thead><tbody>")
    for i, q in enumerate(form["fill"]):
        full = esc(q["text"]).replace(".........", f"<b style='color:#0b3d2e'>{esc(q['answer'])}</b>")
        h.append(f"<tr><td>{i+1}</td><td>{full}</td></tr>")
    h.append("</tbody></table>")
    h.append("<h3 class='q'>خامسًا: المقالي — الإجابة النموذجية وسلّم التصحيح <small>(سؤالان × 10)</small></h3>")
    for i, q in enumerate(form["essay"]):
        h.append(f"<p><b>{i+1}) {esc(q['prompt'])}</b> <span class='small'>[{esc(q['bloom'])}]</span></p>")
        h.append(f"<div class='model'><b>الإجابة النموذجية:</b> {esc(q['model'])}</div>" + rubric_table(q["rubric"]))
    c = form["case"]
    h.append("<h3 class='q'>سادسًا: دراسة الحالة — الإجابات النموذجية وسلالم التصحيح <small>(20 درجة)</small></h3>")
    h.append(f"<div class='case-box'><div class='title'>{esc(c['title'])}</div><p class='small'>{esc(c['scenario'])}</p></div>")
    for j, t in enumerate(c["tasks"]):
        h.append(f"<p><b>المهمة {j+1}: {esc(t['q'])}</b> <span class='small'>({t['marks']} درجات)</span></p>")
        h.append(f"<div class='model'><b>الإجابة النموذجية:</b> {esc(t['model'])}</div>" + rubric_table(t["criteria"]))
    return "".join(h)

# ---------------- QA section ----------------
def qa_section(units, rep, comp, crep):
    g, cg = rep["global"], crep["global"]
    h = ["<h2>تقرير ضبط الجودة الآلي</h2>",
         f"<p class='small'>الحزمة: 28 نموذجًا للوحدات (7 وحدات × 4 نماذج) + 10 نماذج شاملة = <b>38 نموذجًا</b>؛ "
         f"إجمالي النصوص المفحوصة <b>{cg['items_total']}</b> (منها {cg['comp_items']} في النماذج الشاملة)؛ "
         f"الاستقلالية <b>{cg['uniqueness_pct']}%</b>؛ النصوص المكررة <b>{len(cg['exact_duplicates'])}</b>؛ "
         f"الأزواج شديدة التشابه <b>{cg['near_duplicate_count']}</b>.</p>",
         "<p class='small'>الحكم الآلي: <span class='ok'>ناجح</span> — 0 أخطاء، 0 تحذيرات في الفحصين (الوحدات والنماذج الشاملة). "
         "كل نموذج شامل يغطي الدروس الـ23 في الوحدات السبع، وكل سؤال فيه (36 سؤالًا) مركّب بين وحدتين على الأقل. "
         "وكل سؤال مقالي في نماذج الوحدات (56 سؤالًا) والنماذج الشاملة (20 سؤالًا) مصحوب بإجابة نموذجية استرشادية إلى جانب سلّم التصحيح.</p>",
         "<h3 class='q'>أ) النماذج الشاملة العشرة (100 درجة لكل نموذج)</h3>",
         "<div class='comp-qa'><table><thead><tr><th>النموذج</th><th>الموضوع</th><th>تسلسل مفاتيح MCQ</th><th>توزيع أ/ب/جـ/د</th><th>أطول تتابع</th><th>نمط دوري؟</th><th>مواضع المطابقة (ب)</th><th>محاذاة أفقية</th><th>بلوم دنيا/عليا</th></tr></thead><tbody>"]
    for f, cf in zip(crep["forms"], comp):
        m = f["mcq"]
        dist = "/".join(str(m["distribution"][L]) for L in LETTERS)
        cyc = "<span class='bad'>نعم</span>" if m["cyclic"] else "<span class='ok'>لا ✓</span>"
        al = "<span class='ok'>0 مخالفة ✓</span>" if f["matching"]["zero_alignment"] else "<span class='bad'>مخالفة</span>"
        h.append(f"<tr><td><b>{f['id']}</b></td><td class='small'>{esc(f['title'].replace('الامتحان الشامل ', ''))}</td><td>{' '.join(m['answers'])}</td>"
                 f"<td>{dist}</td><td>{m['max_streak']} (الحد 2)</td><td>{cyc}</td><td>{'، '.join(str(x) for x in f['matching']['key_positions'])}</td>"
                 f"<td>{al}</td><td>{f['bloom']['lower_pct']}% / {f['bloom']['higher_pct']}%</td></tr>")
    h.append("</tbody></table>")
    h.append("<p class='small'>كل الأسئلة الشاملة موزعة على الدروس الـ23 (لا درس دون تغطية)، والأسئلة كلها مركّبة بين الوحدات؛ "
             "فعلى سبيل المثال يربط سؤال البيانات والتنقية بين الوحدة الخامسة والسادسة والسابعة، وتربط دراسة الحالة بين الأمن (الثانية) والويب (الثالثة) "
             "والتصميم (الرابعة) والتنقية (الخامسة) والإحصاء (السادسة) والتعلّم الآلي (السابعة).</p></div>")
    h.append("<h3 class='q'>ب) نماذج الوحدات (28 نموذجًا × 50 درجة)</h3>")
    h.append("<table><thead><tr><th>الوحدة</th><th>النموذج</th><th>تسلسل المفاتيح</th><th>توزيع أ/ب/جـ/د</th><th>أطول تتابع</th><th>دوري؟</th><th>محاذاة المطابقة</th><th>بلوم</th></tr></thead><tbody>")
    for ur in rep["units"]:
        for f in ur["forms"]:
            m = f["mcq"]
            dist = "/".join(str(m["distribution"][L]) for L in LETTERS)
            cyc = "<span class='bad'>نعم</span>" if m["cyclic"] else "<span class='ok'>لا ✓</span>"
            al = "<span class='ok'>0 مخالفة ✓</span>" if f["matching"]["zero_alignment"] else "<span class='bad'>مخالفة</span>"
            h.append(f"<tr><td>{ur['unit']}</td><td><b>{f['form']}</b></td><td>{' '.join(m['answers'])}</td><td>{dist}</td><td>{m['max_streak']}</td>"
                     f"<td>{cyc}</td><td>{al}</td><td>{f['bloom']['lower_pct']}% / {f['bloom']['higher_pct']}%</td></tr>")
    h.append("</tbody></table>")
    h.append("<p class='small'>منهجية الفحص: توزيع الحروف وتكافؤ الخيارات (أطول خيار ÷ أقصر خيار ≤ 1.8)، حظر الأنماط الدورية بكل نوافذ التباديل الأربعة "
             "وبأي فترة أقل من طول التسلسل، أقصى تتابع 2، صفر محاذاة أفقية في 380 مطابقة (38 نموذجًا × 10 صفوف)، "
             "مطابقة النصوص بعد التطبيع عبر الحزمتين، وحظر النصوص النائبة.</p>")
    return "".join(h)

def build():
    units = load_units()
    comp = load_comp()
    rep = json.load(open(os.path.join(OUT, "qa_report.json"), encoding="utf-8"))
    crep = json.load(open(os.path.join(OUT, "qa_comp_report.json"), encoding="utf-8"))
    here = os.path.dirname(os.path.abspath(__file__))
    css_all = EXTRA_CSS + open(os.path.join(here, "viewer_print.css"), encoding="utf-8").read()
    js_all = open(os.path.join(here, "viewer_print.js"), encoding="utf-8").read()
    parts = [f"<style>{css_all}</style>", "<div id='screen-root'>"]
    parts.append("<div class='top'><h1>النماذج الامتحانية المعيارية — العرض التفاعلي</h1>"
                 f"<p>{esc(SUBJECT)} — {esc(GRADE)} — الترم الأول والترم الثاني</p>"
                 "<div class='chips'><span class='chip'>7 وحدات × 4 نماذج (A–D) = 28 نموذجًا</span>"
                 "<span class='chip'>10 نماذج شاملة لكل المنهج (G1–G10)</span>"
                 "<span class='chip'>38 نموذجًا إجمالًا</span>"
                 "<span class='chip'>استقلالية 100%</span>"
                 "<span class='chip'>0 أخطاء QA</span></div></div>")
    nav_links = "".join(f"<a href='#unit{u['unit']}'>الوحدة {u['unit']}</a>" for u in units)
    nav_links += "<a href='#comp'>النماذج الشاملة (10)</a><a href='#qa'>تقرير الجودة</a>"
    parts.append(f"<div class='wrap'><nav class='tabs screen-only'>{nav_links}</nav>"
                 "<div class='toolbar screen-only' id='printBar'>"
                 "<button type='button' onclick='printWithAnswers()'>🖨 طباعة مع الإجابات والمفاتيح</button>"
                 "<button type='button' class='ghost' onclick='printWithoutAnswers()'>🖨 طباعة نسخة الطالب فقط</button>"
                 "<label><input type='checkbox' id='studentCopy'> نسخة الطالب فقط (بدون مفاتيح)</label>"
                 "<button type='button' class='ghost' onclick='toggleAllDetails()'>إظهار/إخفاء كل الأجوبة</button>"
                 "<span class='small' id='pgInfo'>وضع الطباعة: مع الإجابات والمفاتيح — تُحسب الصفحات تلقائيًا عند الطباعة.</span></div>")
    parts.append("<div class='instructions'><b>كيف تستخدم الملف؟</b> على الشاشة اضغط «إظهار الإجابة» تحت أي سؤال لتظهر الإجابة النموذجية والتفسير وسلّم التصحيح. "
                 "وعند الطباعة تُعاد الصفحات تلقائيًا إلى أقل عدد من أوراق A4 بإطار مزدوج وفواصل ذكية وبالألوان نفسها كما في المتصفح: "
                 "تظهر مفاتيح كل وحدة (وتشمل الإجابات النموذجية للمقالي ودراسة الحالة) بعد نماذجها وقبل الوحدة التالية، ثم مفاتيح الامتحانات الشاملة العشرة في النهاية. "
                 "«طباعة نسخة الطالب فقط» تخفي المفاتيح وتُدرج الإجابات النموذجية للمقالي ودراسة الحالة داخل النماذج المطبوعة.</div>")
    # ---- units ----
    for u in units:
        uno = u["unit"]
        parts.append(f"<section class='unit-block' id='unit{uno}'><div class='unit-title'><h2>الوحدة {uno}: {esc(u['title'])}</h2>"
                     f"<div class='small'>{esc(u['chapter'])} — {esc(TERM_LABEL[uno])} — الكتاب: {esc(u['book'])} صفحات {esc(u['page_range'])} — 4 نماذج (50 درجة لكل نموذج)</div></div>")
        parts.append("<div class='toc-block'><div class='instructions'><b>فهرس الوحدة:</b> " +
                     "، ".join(f"نموذج {f['id']}" for f in u["forms"]) +
                     " — كل نموذج: 5 MCQ + مطابقة 10×12 + صواب/خطأ 4 + ملء فراغ 4 + مقالي 2 + دراسة حالة.</div></div>")
        for form in u["forms"]:
            parts.append(f"<article class='form-block' id='unit{uno}-{form['id']}'>{unit_form_inline(u, form)}</article>")
        keys = "".join(form_key(u, form) for form in u["forms"])
        parts.append(f"<section class='print-only print-keys' id='keys{uno}'><div class='unit-title'><h2>مفاتيح إجابات الوحدة {uno}: {esc(u['title'])}</h2>"
                     f"<div class='small'>تُطبع بعد نماذج الوحدة {uno} وقبل الوحدة {uno+1 if uno < 7 else '—'} — دليل المعلم</div></div>{keys}</section></section>")
    # ---- comprehensive ----
    parts.append("<section class='unit-block comp-block' id='comp'><div class='unit-title' style='background:#8a6d1f'><h2>الامتحانات الشاملة العشرة (G1–G10) — المنهج كامل</h2>"
                 "<div class='small'>كل نموذج: 100 درجة — 180 دقيقة — 10 MCQ + مطابقة 10×12 + صواب/خطأ 5 + ملء فراغ 5 + مقالي 2 + دراسة حالة (4 مهام × 5) — أسئلة مركّبة بين الوحدات السبع</div></div>")
    parts.append("<div class='toc-block'><table><thead><tr><th>النموذج</th><th>المحور</th><th>التغطية والتركيب</th></tr></thead><tbody>" +
                 "".join(f"<tr><td><b>{f['id']}</b></td><td>{esc(f['theme'])}</td><td>الدروس الـ23 كلها — 36 سؤالًا مركّبًا بين وحدتين على الأقل</td></tr>" for f in comp) +
                 "</tbody></table><div class='instructions'><b>ترتيب الطباعة:</b> النماذج العشرة أولًا، ثم مفاتيح الإجابات العشرة كاملةً في نهاية الملف — وتُوزَّع الصفحات تلقائيًا على أقل عدد من أوراق A4.</div></div>")
    for form in comp:
        parts.append(f"<article class='form-block' id='comp-{form['id']}'>{comp_form_inline(form)}</article>")
    ckeys = "".join(comp_key(f) for f in comp)
    parts.append(f"<section class='print-only print-keys' id='comp-keys'><div class='unit-title' style='background:#8a6d1f'><h2>مفاتيح إجابات الامتحانات الشاملة G1–G10</h2>"
                 f"<div class='small'>دليل المعلم — إجابات نموذجية موسعة وسلالم تصحيح تفصيلية لكل نموذج</div></div>{ckeys}</section></section>")
    # ---- QA ----
    parts.append(f"<section id='qa'>{qa_section(units, rep, comp, crep)}</section>")
    parts.append("</div></div>")
    parts.append("<div id='pages-out' class='print-root' aria-hidden='true'></div>")
    parts.append("<div id='pgStatus' class='pg-status screen-only'></div>")
    parts.append(f"<script>{js_all}</script>")
    base_css = __import__("render_common").CSS
    html = ("<!DOCTYPE html><html lang='ar' dir='rtl'><head><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width, initial-scale=1'>"
            "<title>النماذج الامتحانية المعيارية — العرض التفاعلي والطباعة</title>"
            f"<style>{base_css}</style>" + "".join(parts) + "</body></html>")
    path = os.path.join(OUT, "interactive_exam_viewer.html")
    open(path, "w", encoding="utf-8").write(html)
    return path

if __name__ == "__main__":
    p = build()
    print(p, os.path.getsize(p) // 1024, "KB")
