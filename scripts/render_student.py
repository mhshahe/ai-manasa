# -*- coding: utf-8 -*-
"""Build output/student_exam_papers.html — answers are NOT included anywhere in this file."""
import os
from common import load_units, OUT, LETTERS
from render_common import doc, cover, esc, fill_blank, opts_html, matching_arrays, TERM_LABEL

def form_section(u, form):
    fid = form["id"]
    arr, key, distract = matching_arrays(u, form)
    h = []
    h.append(f"<div class='form-head'><h2>نموذج {fid}</h2><span class='tag'>الدرجة: 50 — الزمن: 90 دقيقة</span></div>")
    h.append("<div class='instructions'><b>تعليمات:</b> أجب عن جميع الأسئلة. لكل سؤال اختيار من متعدد إجابة صحيحة واحدة فقط. "
             "اكتب إجابتك عن أسئلة المطابقة برقم البديل من العمود (ب) بعد قراءة القائمة كاملة. "
             "في أسئلة الصواب والخطأ صحّح العبارة الخاطئة. اكتب بخط واضح.</div>")
    # 1 MCQ
    h.append("<h3 class='q'>أولًا: الاختيار من متعدد <small>(5 أسئلة × 2 درجتان = 10 درجات)</small></h3><ol class='items'>")
    for q in form["mcq"]:
        h.append(f"<li><div class='stem'>{esc(q['stem'])}</div>{opts_html(q['options'])}</li>")
    h.append("</ol>")
    # 2 Matching
    h.append("<h3 class='q'>ثانيًا: المطابقة <small>(10 مفردات × درجة = 10 درجات — في العمود ب بديلان إضافيان)</small></h3>")
    h.append("<table class='match'><thead><tr><th colspan='2'>العمود (أ): المفردة</th><th colspan='2'>العمود (ب): البديل</th></tr></thead><tbody>")
    for i in range(12):
        a_cell = f"<span class='num'>{i+1}</span> {esc(form['matching']['pairs'][i]['term'])}" if i < 10 else ""
        h.append(f"<tr><td class='num'>{i+1 if i < 10 else ''}</td><td>{esc(form['matching']['pairs'][i]['term']) if i < 10 else ''}</td>"
                 f"<td class='num'>{i+1}</td><td>{esc(arr[i])}</td></tr>")
    h.append("</tbody></table>")
    # 3 T/F
    h.append("<h3 class='q'>ثالثًا: الصواب والخطأ <small>(4 عبارات × درجة = 4 درجات، مع تصويب العبارة الخاطئة)</small></h3><ol class='items'>")
    for q in form["tf"]:
        h.append(f"<li><div class='tf-line'><span>{esc(q['text'])}</span><span class='tf-box'>صواب ☐ &nbsp; خطأ ☐</span></div>"
                 "<div class='small'>التصويب إن كانت خاطئة: <span class='blank' style='min-width:420px'></span></div></li>")
    h.append("</ol>")
    # 4 Fill
    h.append("<h3 class='q'>رابعًا: ملء الفراغ <small>(4 بنود × درجة = 4 درجات)</small></h3><ol class='items'>")
    for q in form["fill"]:
        h.append(f"<li>{fill_blank(q['text'])}</li>")
    h.append("</ol>")
    # 5 Essay
    h.append("<h3 class='q'>خامسًا: الأسئلة المقالية القصيرة <small>(سؤالان × 5 درجات = 10 درجات)</small></h3><ol class='items'>")
    for q in form["essay"]:
        h.append(f"<li><div>{esc(q['prompt'])}</div><div class='answer-lines'></div></li>")
    h.append("</ol>")
    # 6 Case
    c = form["case"]
    h.append("<h3 class='q'>سادسًا: دراسة الحالة <small>(12 درجة — فكّر كمهندس: ابحث ثم قرّر: تشخيص + قرار + تبرير)</small></h3>")
    h.append(f"<div class='case-box'><div class='title'>{esc(c['title'])}</div><p>{esc(c['scenario'])}</p></div><ol class='items'>")
    for t in c["tasks"]:
        h.append(f"<li><div>{esc(t['q'])} <span class='small'>({t['marks']} درجات)</span></div><div class='answer-lines'></div></li>")
    h.append("</ol>")
    h.append("<div class='footer'>انتهت أسئلة النموذج — راجع إجاباتك قبل التسليم</div>")
    return "".join(h)

def build():
    units = load_units()
    body = [cover("كراسة الطالب — النماذج الامتحانية المعيارية",
                  "7 وحدات × 4 نماذج (A، B، C، D) = 28 نموذجًا",
                  "الترم الأول: الوحدات 1–4 &nbsp;|&nbsp; الترم الثاني: الوحدات 5–7 &nbsp;|&nbsp; الدرجة الكلية لكل نموذج: 50 درجة")]
    # Table of contents
    toc = []
    for u in units:
        toc.append(f"<div><b>الوحدة {u['unit']}: {esc(u['title'])}</b> — {esc(TERM_LABEL[u['unit']])} "
                   f"(النماذج: {'، '.join(f['id'] for f in u['forms'])})</div>")
    body.append("<section class='page'><h1 style='color:#0b3d2e'>فهرس الكراسة</h1>"
                "<p class='small'>كل نموذج مستقل كليًا عن غيره، ومجرد من الإجابات. توزيع الدرجات داخل كل نموذج: "
                "اختيار من متعدد 10 + مطابقة 10 + صواب وخطأ 4 + ملء فراغ 4 + مقالي 10 + دراسة حالة 12 = <b>50 درجة</b>.</p>"
                f"<div class='toc'>{''.join(toc)}</div></section>")
    for u in units:
        body.append("<section class='page'><div class='unit-head'>"
                    f"<h1>الوحدة {u['unit']} — {esc(u['chapter'])}: {esc(u['title'])}</h1>"
                    f"<div class='meta'>{esc(u['term'])} &nbsp;|&nbsp; الكتاب المدرسي: {esc(u['book'])} — صفحات {esc(u['page_range'])} &nbsp;|&nbsp; الدروس: "
                    f"{esc('، '.join(l['code'] + ' ' + l['title'] for l in u['lessons']))}</div></div></section>")
        for form in u["forms"]:
            body.append("<section class='page'>" + form_section(u, form) + "</section>")
    html = doc("كراسة الطالب — النماذج الامتحانية المعيارية", "".join(body))
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "student_exam_papers.html")
    open(path, "w", encoding="utf-8").write(html)
    return path

if __name__ == "__main__":
    print(build())
