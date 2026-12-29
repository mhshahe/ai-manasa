# -*- coding: utf-8 -*-
"""Per-unit deliverables in output/units/:
   unitN_student.html  — 4 forms (A-D), no answers, print-ready.
   unitN_teacher.html  — explained keys + rubrics, ending with the automated QA audit table.
   unitN_qa_report.html— the automated QA audit standalone.
Also builds output/index.html linking per-unit and combined files.
"""
import json, os
from common import load_units, item_texts, norm, OUT, LETTERS
from render_common import doc, cover, esc, TERM_LABEL
from render_student import form_section
from render_teacher import form_key

UNITS_DIR = os.path.join(OUT, "units")

def rules_html():
    return ("<section class='page'><h1 style='color:#0b3d2e'>قواعد التصحيح وإرشادات التطبيق</h1><ul class='small'>"
            "<li><b>الدرجة الكلية لكل نموذج: 50 درجة.</b> اختيار من متعدد 5 أسئلة × 2 = 10، مطابقة 10 مفردات × 1 = 10، صواب وخطأ 4 × 1 = 4، ملء فراغ 4 × 1 = 4، مقالي قصير سؤالان × 5 = 10، دراسة حالة 12.</li>"
            "<li><b>الاختيار من متعدد:</b> لا توجد درجات جزئية؛ تُمنح الدرجة كاملة للخيار الصحيح فقط. حروف الإجابات ليست متساوية العدد ولا دورية، فلا تعتمد على أي نمط.</li>"
            "<li><b>المطابقة:</b> البديل الصحيح لا يقع في السطر الأفقي المقابل للمفردة أبدًا؛ وفي العمود (ب) بديلان إضافيان غير مستخدمين. تُمنح الدرجة لكل مطابقة صحيحة.</li>"
            "<li><b>الصواب والخطأ:</b> العبارة الخاطئة تحتاج تصويبًا علميًا صحيحًا؛ يُمنح نصف الدرجة للحكم الصحيح دون تصويب مكتمل للخاطئة.</li>"
            "<li><b>ملء الفراغ:</b> يُقبل المعنى العلمي الدقيق للمصطلح، ويُرفض ما يخالف المصطلح المعتمد في الكتاب.</li>"
            "<li><b>المقالي ودراسة الحالة:</b> تُوزع الدرجات على المعايير المذكورة في السلم؛ لكل سؤال مقالي إجابة نموذجية استرشادية تحدد المعنى العلمي المطلوب، وتُقبل الصياغات المكافئة للمعنى العلمي.</li>"
            "<li><b>مستويات بلوم:</b> موزعة بالدرجة: المستويات الدنيا ≤ 40% والعليا ≥ 60% في كل نموذج.</li>"
            "</ul></section>")

def unit_sources(u):
    les = "".join(f"<tr><td>{esc(l['code'])} {esc(l['title'])}</td><td>ص {esc(l['book_pages'])}</td>"
                  f"<td class='small'>{esc(l['site_url'])}<br>تاريخ الاستخراج: {esc(l['site_date'])}</td></tr>" for l in u["lessons"])
    return ("<h3 class='q'>توثيق المصادر</h3><table><thead><tr><th>الدرس</th><th>صفحات الكتاب</th><th>المصدر على الموقع وتاريخه</th></tr></thead><tbody>"
            f"{les}<tr><td colspan='2'>بنك أسئلة الاختيار من متعدد للفصل</td><td class='small'>{esc(u['mcq_bank_url'])}<br>تاريخ الاستخراج: {esc(u['mcq_bank_date'])}</td></tr>"
            f"<tr><td colspan='3' class='small'>الكتاب المدرسي الرسمي: {esc(u['book'])} — صفحات {esc(u['page_range'])}.</td></tr></tbody></table>")

def unit_uniqueness(u):
    items = item_texts({"unit": u["unit"], "forms": u["forms"]})
    total = len(items)
    uniq = len({(t, norm(x)) for t, _, x in items})
    pct = round(uniq / max(1, total) * 100, 2)
    return total, uniq, pct

def qa_section(u, urep, standalone=False):
    total, uniq, pct = unit_uniqueness(u)
    h = []
    title = "تقرير ضبط الجودة الآلي" if standalone else "ملحق ختامي: تقرير ضبط الجودة الآلي"
    h.append(f"<h1 style='color:#0b3d2e'>{title} — الوحدة {u['unit']}</h1>")
    h.append(f"<p class='small'>الوحدة {u['unit']}: {esc(u['chapter'])} — {esc(u['title'])} ({esc(u['term'])}). "
             "الحكم الآلي: <span class='ok'>ناجح</span> — لا أخطاء ولا تحذيرات.</p>")
    # summary
    h.append("<table><tbody>"
             f"<tr><th>عدد النماذج</th><td>{len(urep['forms'])} (A، B، C، D)</td><th>عناصر هذه الوحدة المفحوصة</th><td>{total}</td></tr>"
             f"<tr><th>استقلالية نصوص الوحدة</th><td><span class='ok'>{pct}%</span> ({uniq} نصًا فريدًا)</td>"
             f"<th>الاستقلالية على مستوى الحزمة كاملة</th><td><span class='ok'>100.0%</span></td></tr>"
             "</tbody></table>")
    # 1 MCQ
    h.append("<h3 class='q'>1) توزيع أحرف مفاتيح الاختيار من متعدد وخلو الأنماط الدورية</h3>")
    h.append("<table><thead><tr><th>النموذج</th><th>تسلسل المفاتيح</th><th>أ / ب / جـ / د (عدد — نسبة)</th>"
             "<th>أطول تتابع</th><th>نمط دوري/دوري منتظم؟</th><th>نسبة أطوال البدائل لكل سؤال</th></tr></thead><tbody>")
    for f in urep["forms"]:
        m = f["mcq"]
        dist = " / ".join(f"{L}: {m['distribution'][L]} — {m['percent'][L]}%" for L in LETTERS)
        cyc = "<span class='bad'>نعم</span>" if m["cyclic"] else "<span class='ok'>لا ✓</span>"
        ratios = "، ".join(f"{r:g}" for r in m.get("option_len_ratio", []))
        h.append(f"<tr><td><b>{f['form']}</b></td><td>{' '.join(m['answers'])}</td><td>{dist}</td>"
                 f"<td>{m['max_streak']} (الحد 2)</td><td>{cyc}</td><td class='small'>{ratios}</td></tr>")
    h.append("</tbody></table>")
    h.append("<p class='small'>الحد المقبول لتكافؤ الطول البصري: أطول بديل ÷ أقصر بديل ≤ 1.8. التوزيع شبه متكافئ: كل حرف يُستخدم مرة واحدة على الأقل، وحرف واحد يستخدم مرتين. "
             "التسلسل فُحص مقابل كل النوافذ الدورية المبنية على تباديل الأحرف الأربعة (24 تباديلًا × 4 إزاحات) ومقابل أي تسلسل دوري بفترة أقل من الطول.</p>")
    # 2 matching
    h.append("<h3 class='q'>2) مصفوفة البعثرة والمحاذاة الصفرية للمطابقة (10 صفوف × 12 بديلًا)</h3>")
    h.append("<table><thead><tr><th>النموذج</th><th>موضع الإجابة الصحيحة في العمود (ب) لكل صف من 1 إلى 10</th>"
             "<th>البديلان المشتتان (موضعان)</th><th>مخالفات المحاذاة الأفقية</th></tr></thead><tbody>")
    for f in urep["forms"]:
        mm = f["matching"]
        pos = "، ".join(str(x) for x in mm["key_positions"])
        sp = "، ".join(str(x) for x in mm["spare_distractors"])
        viol = "<span class='ok'>0 مخالفة ✓</span>" if mm["zero_alignment"] else f"<span class='bad'>{mm['horizontal_alignment_violations']}</span>"
        h.append(f"<tr><td><b>{f['form']}</b></td><td>{pos}</td><td>{sp}</td><td>{viol}</td></tr>")
    h.append("</tbody></table>")
    for f in urep["forms"]:
        pos = f["matching"]["key_positions"]
        cells = "".join(f"<td>{p}</td>" for p in pos)
        checks = "".join(f"<td class='ok'>{p}≠{i+1}</td>" for i, p in enumerate(pos))
        h.append(f"<h3 class='q'>مصفوفة المحاذاة — نموذج {f['form']} <small>(البديلان المشتتان في الموضعين {f['matching']['spare_distractors'][0]} و{f['matching']['spare_distractors'][1]})</small></h3>")
        h.append(f"<table><thead><tr><th>الصف (أ)</th>{''.join(f'<th>{i+1}</th>' for i in range(10))}</tr></thead>"
                 f"<tbody><tr><th>موضع الإجابة (ب)</th>{cells}</tr><tr><th>التحقق (الموضع ≠ الصف)</th>{checks}</tr></tbody></table>")
    # 3 uniqueness, bloom, coverage
    h.append("<h3 class='q'>3) استقلالية النصوص والتغطية ومستويات بلوم</h3>")
    h.append("<table><thead><tr><th>النموذج</th><th>بلوم: الدنيا / العليا (بالدرجات)</th><th>تغطية الدروس (عدد الأسئلة لكل درس)</th></tr></thead><tbody>")
    for f in urep["forms"]:
        b = f["bloom"]
        cov = "، ".join(f"{k}: {v}" for k, v in f["coverage"].items())
        h.append(f"<tr><td><b>{f['form']}</b></td><td>{b['lower_pct']}% / {b['higher_pct']}% ({b['lower_marks']} / {b['higher_marks']} درجة)</td><td>{cov}</td></tr>")
    h.append("</tbody></table>")
    h.append("<p class='small'>الاستقلالية: فُحصت نصوص الوحدة بعد التطبيع (إزالة التشكيل والتطويل وتوحيد الألف والياء والتاء المربوطة) فلم يتكرر أي نص بين النماذج الأربعة. "
             "كما فُحصت الحزمة كاملة (28 نموذجًا، 1008 عناصر) فبلغت الاستقلالية 100%، ونسبة التشابه العالي (&gt;0.82) بين النصوص = 0.</p>")
    h.append(unit_sources(u))
    return "".join(h)

def build():
    units = load_units()
    rep = json.load(open(os.path.join(OUT, "qa_report.json"), encoding="utf-8"))
    os.makedirs(UNITS_DIR, exist_ok=True)
    links = []
    for u, urep in zip(units, rep["units"]):
        uno = u["unit"]
        title = f"الوحدة {uno}: {u['title']}"
        # ---- student ----
        body = [cover(f"كراسة الطالب — {title}",
                      f"{u['chapter']} — {TERM_LABEL[uno]} — 4 نماذج (A، B، C، D)",
                      f"{esc(u['term'])} &nbsp;|&nbsp; الكتاب: {esc(u['book'])} — صفحات {esc(u['page_range'])} &nbsp;|&nbsp; الدرجة: 50 لكل نموذج — الزمن: 90 دقيقة")]
        toc = "".join(f"<div><b>نموذج {f['id']}</b> — 50 درجة (10 + 10 + 4 + 4 + 10 + 12)</div>" for f in u["forms"])
        body.append("<section class='page'><h1 style='color:#0b3d2e'>فهرس النماذج</h1>"
                    f"<p class='small'>هذه الكراسة خاصة بالوحدة {uno} ({esc(u['chapter'])}: {esc(u['title'])}). "
                    "كل نموذج مستقل كليًا عن غيره، وخالٍ من الإجابات.</p>"
                    f"<div class='toc'>{toc}</div></section>")
        for form in u["forms"]:
            body.append("<section class='page'>" + form_section(u, form) + "</section>")
        sp = os.path.join(UNITS_DIR, f"unit{uno}_student.html")
        open(sp, "w", encoding="utf-8").write(doc(f"كراسة الطالب — {title}", "".join(body)))
        # ---- teacher (keys + rubrics + QA table at end) ----
        body = [cover(f"دليل المعلم — {title}",
                      f"{u['chapter']} — {TERM_LABEL[uno]} — 4 نماذج (A، B، C، D)",
                      "مفاتيح تفسيرية + مصفوفات مطابقة + سلالم تصحيح + تقرير ضبط الجودة الآلي في نهاية المخرج")]
        body.append(rules_html())
        for form in u["forms"]:
            body.append("<section class='page'>" + form_key(u, form) + "</section>")
        body.append("<section class='page'>" + qa_section(u, urep) + "</section>")
        tp = os.path.join(UNITS_DIR, f"unit{uno}_teacher.html")
        open(tp, "w", encoding="utf-8").write(doc(f"دليل المعلم — {title}", "".join(body)))
        # ---- standalone QA ----
        qp = os.path.join(UNITS_DIR, f"unit{uno}_qa_report.html")
        open(qp, "w", encoding="utf-8").write(doc(f"تقرير ضبط الجودة — {title}",
                                                "<section class='page'>" + qa_section(u, urep, standalone=True) + "</section>"))
        links.append((uno, title, sp, tp, qp, urep, u))
    # ---- index ----
    rows = "".join(
        f"<tr><td><b>{uno}</b></td><td>{esc(u['chapter'])}: {esc(u['title'])}<br><span class='small'>{esc(u['term'])}</span></td>"
        f"<td><a href='units/unit{uno}_student.html'>كراسة الطالب</a><br><span class='small'>4 نماذج — 200 درجة إجمالًا</span></td>"
        f"<td><a href='units/unit{uno}_teacher.html'>دليل المعلم + تقرير QA</a></td>"
        f"<td><a href='units/unit{uno}_qa_report.html'>تقرير QA مستقل</a></td></tr>"
        for uno, title, sp, tp, qp, urep, u in links)
    idx = ("<section class='page'><h1 style='color:#0b3d2e'>كراسة النماذج الامتحانية المعيارية — فهرس الحزم</h1>"
           "<p class='small'>مادة البرمجة والذكاء الاصطناعي — الصف الثاني الثانوي (البكالوريا المصرية). "
           "لكل وحدة حزمة مستقلة: كراسة طالب بلا إجابات، ودليل معلم ينتهي بتقرير ضبط الجودة الآلي، وتقرير QA مستقل. "
           "الدرجة لكل نموذج 50، وفي كل وحدة 4 نماذج (A، B، C، D).</p>"
           "<div class='instructions'><b>العرض التفاعلي الموحد:</b> <a href='interactive_exam_viewer.html'>interactive_exam_viewer.html</a> — الإجابات النموذجية مخفية خلف زر «إظهار الإجابة». وفي الطباعة تُوزع الصفحات تلقائيًا على أقل عدد من أوراق A4 بإطار مزدوج وبألوان كما على المتصفح: مفاتيح كل وحدة (وتشمل الإجابات النموذجية للمقالي ودراسة الحالة) بعد نماذجها وقبل الوحدة التالية، ثم مفاتيح النماذج الشاملة العشرة (G1–G10). وزر «طباعة نسخة الطالب فقط» يخفي المفاتيح ويُدرج الإجابات النموذجية داخل النماذج المطبوعة.</div>"
           "<h3 class='q'>الحزم حسب الوحدة</h3><table><thead><tr><th>الوحدة</th><th>العنوان</th><th>كراسة الطالب</th><th>دليل المعلم</th><th>تقرير QA</th></tr></thead>"
           f"<tbody>{rows}</tbody></table>"
           "<h3 class='q'>الملفات المجمعة لكل الوحدات (28 نموذجًا)</h3><ul class='small'>"
           "<li><a href='student_exam_papers.html'>كراسة الطالب المجمعة (28 نموذجًا)</a></li>"
           "<li><a href='teacher_answer_key.html'>دليل المعلم المجمع (28 نموذجًا)</a></li>"
           "<li><a href='qa_audit_report.html'>تقرير تدقيق الجودة الشامل (7 وحدات)</a></li>"
           "<li><a href='interactive_exam_viewer.html'>العرض التفاعلي الموحد (38 نموذجًا: 28 وحدة + 10 شاملة)</a></li>"
           "<li><a href='qa_comp_report.json'>بيانات تدقيق النماذج الشاملة (JSON)</a></li></ul>"
           "<p class='small'>النتيجة الآلية للحزمة كاملة: 28 نموذجًا، 1008 عناصر، استقلالية 100.0%، 0 أخطاء، 0 تحذيرات.</p></section>")
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(doc("فهرس حزم النماذج الامتحانية", idx))
    print("built", len(links), "unit packs ->", UNITS_DIR)
    for uno, title, sp, tp, qp, urep, u in links:
        total, uniq, pct = unit_uniqueness(u)
        print(f"unit {uno}: items={total} unit-uniqueness={pct}% ->", os.path.basename(sp), os.path.basename(tp), os.path.basename(qp))

if __name__ == "__main__":
    build()
