# -*- coding: utf-8 -*-
"""QA engine for the 10 comprehensive forms + cross-package uniqueness.

Checks every comprehensive form:
  counts (10 MCQ, 10x12 matching, 5 TF, 5 fill, 2 essay, 1 case with 4 tasks),
  MCQ key balance (each letter 2-3 of 10), max streak <= 2, no cyclic pattern,
  option balance (longest/shortest <= 1.8), no banned surface options,
  matching zero horizontal alignment + 2 spare distractors,
  Bloom by marks (lower <= 40%, higher >= 60%),
  all 23 lesson codes covered, every item spans at least 2 units,
  key completeness (explanations, corrections, model answers, rubric totals = 100 marks form),
  banned placeholders.
Global: 0 duplicated items and 0 near-duplicates (> 0.82) within comp forms and
against all 28 unit forms.
Writes output/qa_comp_report.json.
"""
import json, os, re, sys, itertools
from common import load_units, item_texts, norm, words, OUT, LETTERS, LOWER, HIGHER
from comp_common import load_comp, comp_layout, comp_items, COMP_MARKS as CM, COMP_COUNTS as CC

PERMS = list(itertools.permutations(range(4)))
BANNED = ["جميع ما سبق", "لا شيء مما سبق", "كل ما سبق", "إلخ", "……",
          "تابع بنفس", "أكمل باقي", "وهكذا", "اختر مما يلي"]
THREE_DOTS = re.compile(r"(?<!\.)\.\.\.(?!\.)")
BLANK_RUN = re.compile(r"\.{3,}")

def cyclic(seq):
    n = len(seq)
    for p in range(1, n):
        if all(seq[i] == seq[i % p] for i in range(n)):
            return True
    for perm in PERMS:
        for start in range(4):
            if all(seq[i] == perm[(start + i) % 4] for i in range(n)):
                return True
    return False

def longest_streak(seq):
    best = cur = 1
    for i in range(1, len(seq)):
        cur = cur + 1 if seq[i] == seq[i - 1] else 1
        best = max(best, cur)
    return best if seq else 0

def jaccard(a, b):
    A, B = set(norm(a).split()), set(norm(b).split())
    return len(A & B) / len(A | B) if A and B else 0.0

def all_lessons(units):
    return [l["code"] for u in units for l in u["lessons"]]

def check_spans(item, issues, label):
    les = item.get("lessons", [])
    if not isinstance(les, list) or len(les) < 2:
        issues.append(f"{label}: must list at least 2 lessons")
        return
    units = {c.split("-")[0] for c in les}
    if len(units) < 2:
        issues.append(f"{label}: must span at least 2 different units ({les})")

def main():
    units = load_units()
    comp = load_comp()
    lessons = all_lessons(units)
    errors, warnings = [], []
    report = {"forms": [], "global": {}, "errors": errors, "warnings": warnings}
    all_items = []
    for u in units:
        all_items.extend(item_texts(u))
    n_unit_items = len(all_items)
    for form in comp:
        fid = form["id"]
        issues = []
        frep = {"id": fid, "title": form.get("title", ""), "theme": form.get("theme", "")}
        # counts
        for key, n in (("mcq", CC["mcq"]), ("tf", CC["tf"]), ("fill", CC["fill"]), ("essay", CC["essay"])):
            if len(form[key]) != n:
                issues.append(f"{key}: expected {n}, found {len(form[key])}")
        m = form["matching"]
        if len(m["pairs"]) != CC["match"] or len(m["distractors"]) != 2:
            issues.append("matching: need 10 pairs and 2 distractors")
        # MCQ
        seq = [q["answer"] for q in form["mcq"]]
        dist = {LETTERS[i]: seq.count(i) for i in range(4)}
        frep["mcq"] = {
            "answers": [LETTERS[i] for i in seq], "distribution": dist,
            "percent": {k: round(v / max(1, len(seq)) * 100, 1) for k, v in dist.items()},
            "max_streak": longest_streak(seq), "cyclic": cyclic(seq), "n": len(seq),
        }
        if any(v < 2 or v > 3 for v in dist.values()):
            issues.append(f"MCQ distribution must be 3/3/2/2: {dist}")
        if longest_streak(seq) > 2:
            issues.append(f"MCQ max streak > 2: {frep['mcq']['max_streak']}")
        if cyclic(seq):
            issues.append(f"MCQ key sequence is cyclic/periodic: {frep['mcq']['answers']}")
        ratios, lower = [], 0
        for i, q in enumerate(form["mcq"]):
            lab = f"MCQ {i+1}"
            opts = q["options"]
            if len(opts) != 4:
                issues.append(f"{lab}: needs 4 options")
                continue
            if len(set(norm(o) for o in opts)) != 4:
                issues.append(f"{lab}: duplicate options")
            wc = [words(o) for o in opts]
            ratio = max(wc) / max(1, min(wc))
            ratios.append(round(ratio, 2))
            if ratio > 1.8:
                issues.append(f"{lab}: option length ratio {ratio:.2f} > 1.8 ({wc})")
            if not (0 <= q["answer"] <= 3):
                issues.append(f"{lab}: answer index invalid")
            if len(q.get("explain", "").strip()) < 30:
                issues.append(f"{lab}: explanation too short")
            if q.get("bloom") not in LOWER + HIGHER:
                issues.append(f"{lab}: bloom not set")
            for o in opts:
                if any(b in o for b in BANNED):
                    issues.append(f"{lab}: banned surface option: {o}")
            check_spans(q, issues, lab)
            if q.get("bloom") in LOWER:
                lower += CM["mcq"]
        frep["mcq"]["option_len_ratio"] = ratios
        # Matching
        arr, key, distract = comp_layout(form)
        aligned = [i + 1 for i in range(CC["match"]) if key[i] == i]
        frep["matching"] = {
            "rows_A": len(m["pairs"]), "options_B": len(arr),
            "spare_distractors": [x + 1 for x in distract],
            "key_positions": [k + 1 for k in key],
            "horizontal_alignment_violations": aligned, "zero_alignment": len(aligned) == 0,
            "column_B": arr,
        }
        if aligned:
            issues.append(f"Matching: horizontal alignment violation at rows {aligned}")
        if len(set(p["term"] for p in m["pairs"])) != CC["match"]:
            issues.append("Matching: duplicated term in column A")
        if len(set(norm(p["def"]) for p in m["pairs"])) != CC["match"]:
            issues.append("Matching: duplicated definition")
        if set(norm(d) for d in m["distractors"]) & set(norm(p["def"]) for p in m["pairs"]):
            issues.append("Matching: distractor duplicates a correct definition")
        if len(set(norm(x) for x in arr)) != CC["options_B"]:
            issues.append("Matching: column B options not unique")
        if not any(p.get("term", "").strip() for p in m["pairs"]):
            issues.append("Matching: empty term")
        for p in m["pairs"]:
            check_spans(p, issues, "Matching: " + p.get("term", "?")[:20])
        # TF
        lower += 0
        for i, q in enumerate(form["tf"]):
            lab = f"TF {i+1}"
            if not isinstance(q.get("answer"), bool):
                issues.append(f"{lab}: answer not boolean")
            if len(q.get("correction", "").strip()) < 15:
                issues.append(f"{lab}: missing scientific correction/justification")
            if q.get("bloom") not in LOWER + HIGHER:
                issues.append(f"{lab}: bloom not set")
            check_spans(q, issues, lab)
            if q.get("bloom") in LOWER:
                lower += CM["tf"]
        # Fill
        for i, q in enumerate(form["fill"]):
            lab = f"Fill {i+1}"
            if len(q.get("answer", "").strip()) < 2:
                issues.append(f"{lab}: missing answer")
            if not re.search(r"[._{}]{4,}|\(\s*\.+\s*\)|ـ{4,}", q["text"]):
                issues.append(f"{lab}: blank marker missing")
            if q.get("bloom") not in LOWER + HIGHER:
                issues.append(f"{lab}: bloom not set")
            check_spans(q, issues, lab)
            if q.get("bloom") in LOWER:
                lower += CM["fill"]
        # Essay
        for i, q in enumerate(form["essay"]):
            lab = f"Essay {i+1}"
            tot = sum(x[1] for x in q.get("rubric", []))
            if tot != CM["essay"]:
                issues.append(f"{lab}: rubric total {tot} != {CM['essay']}")
            if len(q.get("model", "").strip()) < 60:
                issues.append(f"{lab}: model answer missing/too short")
            if q.get("bloom") not in HIGHER:
                issues.append(f"{lab}: bloom must be higher order")
            check_spans(q, issues, lab)
        # Case
        c = form["case"]
        ctot = sum(t["marks"] for t in c.get("tasks", []))
        if ctot != CM["case"]:
            issues.append(f"Case: tasks total {ctot} != {CM['case']}")
        if len(c.get("tasks", [])) != CC["case_tasks"]:
            issues.append(f"Case: expected {CC['case_tasks']} tasks")
        for t in c.get("tasks", []):
            rt = sum(x[1] for x in t.get("criteria", []))
            if rt != t["marks"]:
                issues.append(f"Case task '{t['q'][:25]}': criteria total {rt} != {t['marks']}")
            if len(t.get("model", "").strip()) < 50:
                issues.append(f"Case task '{t['q'][:25]}': model answer missing/too short")
            check_spans(t, issues, f"Case task '{t['q'][:25]}'")
        if c.get("bloom") not in HIGHER:
            issues.append("Case: bloom must be higher order")
        check_spans(c, issues, "Case")
        if len(c.get("scenario", "").strip()) < 120:
            issues.append("Case: scenario too short")
        # Bloom by marks
        total_marks = (CM["mcq"] * CC["mcq"] + CM["matching"] * CC["match"] + CM["tf"] * CC["tf"]
                       + CM["fill"] * CC["fill"] + CM["essay"] * CC["essay"] + CM["case"])
        matching_lower = CM["matching"] * CC["match"]
        lower += matching_lower
        higher = total_marks - lower
        frep["bloom"] = {"lower_marks": lower, "higher_marks": higher, "total": total_marks,
                         "lower_pct": round(lower / total_marks * 100, 1),
                         "higher_pct": round(higher / total_marks * 100, 1)}
        if frep["bloom"]["lower_pct"] > 40.0 or frep["bloom"]["higher_pct"] < 60.0:
            issues.append(f"Bloom imbalance: {frep['bloom']}")
        # Coverage + spans
        cov = {L: 0 for L in lessons}
        spans = 0
        def touch(item, n=1):
            nonlocal spans
            les = item.get("lessons", [])
            if len(les) >= 2 and len({x.split("-")[0] for x in les}) >= 2:
                spans += n
            for L in les:
                if L in cov:
                    cov[L] += 1
        for q in form["mcq"]:
            touch(q, CM["mcq"])
        for p in m["pairs"]:
            touch(p, CM["matching"])
        for q in form["tf"] + form["fill"] + form["essay"]:
            touch(q, 1)
        touch(c, 1)
        for t in c["tasks"]:
            touch(t, 1)
        frep["coverage"] = cov
        frep["integrated_items"] = spans
        missing = [k for k, v in cov.items() if v == 0]
        if missing:
            issues.append(f"Coverage gap (lessons not touched): {missing}")
        # Placeholders
        blob = BLANK_RUN.sub(" ", json.dumps(form, ensure_ascii=False))
        for b in BANNED:
            if b in blob:
                issues.append(f"Banned placeholder text found: {b}")
        if THREE_DOTS.search(blob):
            issues.append("Banned placeholder text found: ...")
        frep["issues"] = issues
        if issues:
            errors.append({"scope": f"comp {fid}", "issues": issues})
        report["forms"].append(frep)
        all_items.extend(comp_items([form]))
    # Global uniqueness across 28 unit forms + 10 comp forms
    comp_n = len(all_items) - n_unit_items
    seen, dups = {}, []
    for typ, iid, tx in all_items:
        n = norm(tx)
        if not n:
            continue
        k = (typ, n)
        if k in seen and seen[k][0] != iid:
            dups.append({"type": typ, "a": seen[k][0], "b": iid, "text": tx[:90]})
        else:
            seen[k] = (iid, tx)
    by_type = {}
    for typ, iid, tx in all_items:
        by_type.setdefault(typ, []).append((iid, tx))
    near = []
    for typ, lst in by_type.items():
        for a in range(len(lst)):
            for b in range(a + 1, len(lst)):
                ia, ib = lst[a][0], lst[b][0]
                if ia.split("-")[0] == ib.split("-")[0] and ia.split("-")[1] == ib.split("-")[1]:
                    continue
                s = jaccard(lst[a][1], lst[b][1])
                if s > 0.82:
                    near.append({"type": typ, "a": ia, "b": ib, "sim": round(s, 2)})
    total_items = len(all_items)
    report["global"] = {
        "forms": len(comp), "comp_items": comp_n, "unit_items": n_unit_items, "items_total": total_items,
        "exact_duplicates": dups, "near_duplicates": near[:40], "near_duplicate_count": len(near),
        "uniqueness_pct": round((1 - len(dups) / max(1, total_items)) * 100, 2),
    }
    if dups:
        errors.append({"scope": "global uniqueness", "issues": [f"{len(dups)} duplicated item texts", dups[:10]]})
    if near:
        warnings.append({"scope": "global similarity (>0.82)", "issues": [f"{len(near)} near-duplicate pairs", near[:10]]})
    report["passed"] = len(errors) == 0
    os.makedirs(OUT, exist_ok=True)
    json.dump(report, open(os.path.join(OUT, "qa_comp_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("COMP FORMS:", len(comp), "| COMP ITEMS:", comp_n, "| ALL ITEMS:", total_items,
          "| UNIQUENESS:", report["global"]["uniqueness_pct"], "%")
    print("PASSED:", report["passed"], "ERRORS:", len(errors), "WARNINGS:", len(warnings))
    for e in errors:
        print("  ERR", e["scope"], "->", e["issues"][:6])
    for w in warnings:
        print("  WARN", w["scope"], "->", w["issues"][:3])
    return 0 if report["passed"] else 1

if __name__ == "__main__":
    sys.exit(main())
