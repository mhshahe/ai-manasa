# -*- coding: utf-8 -*-
"""Build output/teacher_answer_key.html — explained keys and grading rubrics."""
import os
from common import load_units, OUT, LETTERS
from render_common import doc, cover, esc, opts_html, matching_arrays, TERM_LABEL

def form_key(u, form):
    fid = form["id"]
    arr, key, distract = matching_arrays(u, form)
    h = [f"<div class='form-head'><h2>مفتاح نموذج {fid}</h2><span class='tag'>50 درجة</span></div>"]
    # MCQ
    h.append("<h3 class='q'>أولًا: الاختيار من متعدد — مفتاح تفسيري <small>(2 درجة لكل سؤال)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>#</th><th style='width:44px'>الإجابة</th><th>نص الخيار الصحيح</th><th>التفسير العلمي المسبب</th></tr></thead><tbody>")
    for i, q in enumerate(form["mcq"]):
        idx = q["answer"]
        h.append(f"<tr><td>{i+1}</td><td><span class='key-tag'>{LETTERS[idx]}</span></td><td>{esc(q['options'][idx])}</td><td>{esc(q['explain'])}</td></tr>")
    h.append("</tbody></table>")
    # Matching
    h.append("<h3 class='q'>ثانيًا: مفتاح المطابقة <small>(10 × 1 درجة — تحقق من موضع الإجابة: لا يساوي رقم الصف)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>صف (أ)</th><th>المفردة</th><th style='width:60px'>البديل (ب)</th><th>نص البديل الصحيح</th><th style='width:90px'>هل الموضع ≠ الصف؟</th></tr></thead><tbody>")
    for i, p in enumerate(form["matching"]["pairs"]):
        pos = key[i] + 1
        h.append(f"<tr><td>{i+1}</td><td>{esc(p['term'])}</td><td><span class='key-tag'>{pos}</span></td><td>{esc(arr[key[i]])}</td>"
                 f"<td class='ok'>{pos} ≠ {i+1} ✓</td></tr>")
    used = set(key)
    extras = [i + 1 for i in range(12) if i not in used]
    h.append("</tbody></table>")
    h.append(f"<p class='small'>البديلان المبعثران الإضافيان (لا يُستخدمان): {extras[0]} — {esc(arr[extras[0]-1])} ؛ {extras[1]} — {esc(arr[extras[1]-1])}.</p>")
    # TF
    h.append("<h3 class='q'>ثالثًا: الصواب والخطأ وتصويب العبارات <small>(4 × 1 درجة)</small></h3>")
    h.append("<table><thead><tr><th style='width:34px'>#</th><th>العبارة</th><th style='width:64px'>الحكم</th><th>التصويب/التعليل المعتمد</th></tr></thead><tbody>")
    for i, q in enumerate(form["tf"]):
        verdict = "<span class='ok'>صواب</span>" if q["answer"] else "<span class='bad'>خطأ</span>"
        h.append(f"<tr><td>{i+1}</td><td>{esc(q['text'])}</td><td>{verdict}</td><td>{esc(q['correction'])}</td></tr>")
    h.append("</tbody></table>")
    # Fill
    h.append("<h3 class='q'>رابعًا: ملء الفراغ <small>(4 × 1 درجة)</small></h3><table><thead><tr><th style='width:34px'>#</th><th>النص المكتمل بالكلمة المفتاحية</th></tr></thead><tbody>")
    for i, q in enumerate(form["fill"]):
        full = esc(q["text"]).replace(".........", f"<b style='color:#0b3d2e'>{esc(q['answer'])}</b>")
        h.append(f"<tr><td>{i+1}</td><td>{full}</td></tr>")
    h.append("</tbody></table>")
    # Essay
    h.append("<h3 class='q'>خامسًا: الأسئلة المقالية — الإجابات النموذجية وسلالم التصحيح <small>(سؤالان × 5 درجات)</small></h3>")
    for i, q in enumerate(form["essay"]):
        h.append(f"<p><b>{i+1}) {esc(q['prompt'])}</b> <span class='small'>[{esc(q['bloom'])}]</span></p>")
        if q.get("model"):
            h.append(f"<div class='model'><b>الإجابة النموذجية:</b> {esc(q['model'])}</div>")
        h.append("<table class='rubric'><thead><tr><th>معيار التصحيح</th><th>الدرجة</th></tr></thead><tbody>")
        for crit, mk in q["rubric"]:
            h.append(f"<tr><td>{esc(crit)}</td><td>{mk}</td></tr>")
        h.append(f"<tr><th>المجموع</th><th>{sum(x[1] for x in q['rubric'])}</th></tr></tbody></table>")
    # Case
    c = form["case"]
    h.append(f"<h3 class='q'>سادسًا: دراسة الحالة — الإجابة النموذجية وسلم التصحيح <small>(12 درجة: تشخيص 4 + قرار 4 + تبرير 4)</small></h3>")
    h.append(f"<div class='case-box'><div class='title'>{esc(c['title'])}</div><p class='small'>{esc(c['scenario'])}</p></div>")
    for j, t in enumerate(c["tasks"]):
        h.append(f"<p><b>المهمة {j+1}: {esc(t['q'])}</b> <span class='small'>({t['marks']} درجات)</span></p>")
        h.append(f"<div class='model'><b>الإجابة النموذجية:</b> {esc(t['model'])}</div>")
        h.append("<table class='rubric'><thead><tr><th>معيار التصحيح</th><th>الدرجة</th></tr></thead><tbody>")
        for crit, mk in t["criteria"]:
            h.append(f"<tr><td>{esc(crit)}</td><td>{mk}</td></tr>")
        h.append(f"<tr><th>المجموع</th><th>{sum(x[1] for x in t['criteria'])}</th></tr></tbody></table>")
    return "".join(h)

def build():
    units = load_units()
    body = [cover("دليل المعلم الموحد — مفاتيح الإجابات وسلالم التصحيح",
                  "28 نموذجًا (A، B، C، D لكل وحدة من الوحدات 1–7)",
                  "كل مفتاح يتضمن: نص الخيار الصحيح + التفسير المسبب + تصويب الصواب والخطأ + مصفوفة المطابقة + إجابات نموذجية للمقالي + سلالم تقدير المقالي ودراسة الحالة")]
    body.append("<section class='page'><h1 style='color:#0b3d2e'>قواعد التصحيح وإرشادات التطبيق</h1>"
                "<ul class='small'>"
                "<li><b>الدرجة الكلية لكل نموذج: 50 درجة.</b> اختبار من متعدد 5 أسئلة × 2 = 10، مطابقة 10 مفردات × 1 = 10، صواب وخطأ 4 × 1 = 4، ملء فراغ 4 × 1 = 4، مقالي قصير سؤالان × 5 = 10، دراسة حالة 12.</li>"
                "<li><b>الاختيار من متعدد:</b> لا توجد درجات جزئية؛ تُمنح الدرجة كاملة للخيار الصحيح فقط. حروف الإجابات ليست متساوية العدد ولا دورية، فلا تعتمد على أي نمط.</li>"
                "<li><b>المطابقة:</b> البديل الصحيح لا يقع في السطر الأفقي المقابل للمفردة أبدًا؛ وفي العمود (ب) بديلان إضافيان غير مستخدمين. تُمنح الدرجة لكل مطابقة صحيحة.</li>"
                "<li><b>الصواب والخطأ:</b> العبارة الخاطئة تحتاج تصويبًا علميًا صحيحًا؛ يُمنح نصف الدرجة للحكم الصحيح دون تصويب مكتمل للخاطئة.</li>"
                "<li><b>ملء الفراغ:</b> يُقبل المعنى العلمي الدقيق للمصطلح، ويُرفض ما يخالف المصطلح المعتمد في الكتاب.</li>"
                "<li><b>المقالي ودراسة الحالة:</b> تُوزع الدرجات على المعايير المذكورة في السلم؛ لا تُخصم درجات على الأسلوب ما لم يكن الأسلوب يعيق المعنى. تُقبل الصياغات المكافئة للمعنى العلمي.</li>"
                "<li><b>مستويات بلوم:</b> موزعة 36% للمستويات الدنيا (تذكر/فهم) و64% للمستويات العليا (تطبيق/تحليل/تقويم/تصميم) في كل نموذج وفق التوزيع بالنواقص الدراسية.</li>"
                "</ul></section>")
    for u in units:
        body.append("<section class='page'><div class='unit-head'>"
                    f"<h1>الوحدة {u['unit']} — {esc(u['chapter'])}: {esc(u['title'])}</h1>"
                    f"<div class='meta'>{esc(u['term'])} &nbsp;|&nbsp; صفحات الكتاب: {esc(u['page_range'])}</div></div></section>")
        for form in u["forms"]:
            body.append("<section class='page'>" + form_key(u, form) + "</section>")
    html = doc("دليل المعلم الموحد — مفاتيح الإجابات وسلالم التصحيح", "".join(body))
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "teacher_answer_key.html")
    open(path, "w", encoding="utf-8").write(html)
    return path

if __name__ == "__main__":
    print(build())
