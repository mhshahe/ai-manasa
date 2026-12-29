# -*- coding: utf-8 -*-
"""QA audit engine for the standardised exam package.

Checks, for every unit and every form:
  1. MCQ key distribution (near-equal, no letter used more than 2 times).
  2. MCQ key sequence: max streak <= 2, no cyclic/periodic window.
  3. MCQ options: no banned surface options, visual/lexical length balance.
  4. Matching: 10 rows vs 12 options, two spare distractors, zero horizontal alignment.
  5. Bloom coverage by marks: lower <= 40%, higher >= 60%.
  6. Lesson coverage: every lesson of the unit is assessed in every form.
  7. Answer key completeness: option text + explanation; TF corrections; rubric totals.
  8. Cross-form/cross-unit uniqueness: 0 duplicated items; similarity ceiling.
  9. Banned placeholders ("جميع ما سبق", "إلخ", "...", etc.).
Outputs output/qa_report.json and returns a pass/fail summary.
"""
import json, os, re, itertools, sys
from common import (load_units, matching_layout, norm, words, ROOT, OUT,
                    LETTERS, LOWER, HIGHER, MARKS, N_MCQ, N_TF, N_FILL, N_ESSAY,
                    N_MATCH, N_OPTIONS, item_texts)

BANNED = ["جميع ما سبق", "لا شيء مما سبق", "كل ما سبق", "إلخ", "……",
          "تابع بنفس", "أكمل باقي", "وهكذا", "اختر مما يلي"]
THREE_DOTS = re.compile(r"(?<!\.)\.\.\.(?!\.)")
BLANK_RUN = re.compile(r"\.{3,}")

PERMS = list(itertools.permutations(range(4)))


def cyclic(seq):
    """True if seq is a contiguous window of an infinite repetition of a 4-letter permutation,
    or a periodic sequence with period < len(seq)."""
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
    if not A or not B:
        return 0.0
    return len(A & B) / len(A | B)


def main():
    units = load_units()
    errors, warnings = [], []
    report = {"units": [], "global": {}, "errors": errors, "warnings": warnings}
    all_items = []
    per_form_max_sim = []

    for u in units:
        uno = u["unit"]
        lessons = [l["code"] for l in u["lessons"]]
        urep = {"unit": uno, "chapter": u["chapter"], "title": u["title"], "term": u["term"],
                "lessons": lessons, "forms": []}
        for form in u["forms"]:
            fid = form["id"]
            fkey = f"{uno}-{fid}"
            frep = {"form": fid, "mcq": {}, "matching": {}, "bloom": {}, "coverage": {}, "issues": []}
            issues = frep["issues"]

            # ---------- counts ----------
            for key, n in (("mcq", N_MCQ), ("tf", N_TF), ("fill", N_FILL), ("essay", N_ESSAY)):
                if len(form[key]) != n:
                    issues.append(f"{key}: expected {n} items, found {len(form[key])}")

            # ---------- MCQ ----------
            mcq = form["mcq"]
            seq = [q["answer"] for q in mcq]
            dist = {LETTERS[i]: seq.count(i) for i in range(4)}
            frep["mcq"] = {
                "answers": [LETTERS[i] for i in seq],
                "distribution": dist,
                "percent": {k: round(v / len(seq) * 100, 1) for k, v in dist.items()},
                "max_streak": longest_streak(seq),
                "cyclic": cyclic(seq),
                "n": len(seq),
            }
            if max(dist.values()) - min(dist.values()) > 1:
                issues.append(f"MCQ distribution unbalanced: {dist}")
            if longest_streak(seq) > 2:
                issues.append(f"MCQ max streak > 2: {frep['mcq']['max_streak']}")
            if cyclic(seq):
                issues.append(f"MCQ key sequence is cyclic/periodic: {frep['mcq']['answers']}")
            ratio_checks = []
            for i, q in enumerate(mcq):
                opts = q["options"]
                if len(opts) != 4:
                    issues.append(f"MCQ {i+1}: needs 4 options")
                if len(set(norm(o) for o in opts)) != 4:
                    issues.append(f"MCQ {i+1}: duplicate options")
                wc = [words(o) for o in opts]
                ratio = max(wc) / max(1, min(wc))
                ratio_checks.append(round(ratio, 2))
                if ratio > 1.8:
                    issues.append(f"MCQ {i+1}: option length ratio {ratio:.2f} > 1.8 ({wc})")
                if not (0 <= q["answer"] <= 3):
                    issues.append(f"MCQ {i+1}: answer index invalid")
                if len(q.get("explain", "").strip()) < 25:
                    issues.append(f"MCQ {i+1}: explanation too short")
                for o in opts:
                    if any(b in o for b in BANNED):
                        issues.append(f"MCQ {i+1}: banned surface option: {o}")
                if q.get("bloom") not in LOWER + HIGHER:
                    issues.append(f"MCQ {i+1}: bloom not set")
                if q.get("lesson") not in lessons:
                    issues.append(f"MCQ {i+1}: lesson tag invalid")
            frep["mcq"]["option_len_ratio"] = ratio_checks

            # ---------- Matching ----------
            m = form["matching"]
            arr, key, distract = matching_layout(uno, fid, m)
            aligned = [i + 1 for i in range(N_MATCH) if key[i] == i]
            frep["matching"] = {
                "rows_A": len(m["pairs"]),
                "options_B": len(arr),
                "spare_distractors": [distract[0] + 1, distract[1] + 1] if len(distract) == 2 else distract,
                "key_positions": [k + 1 for k in key],
                "horizontal_alignment_violations": aligned,
                "zero_alignment": len(aligned) == 0,
                "column_B": arr,
            }
            if len(m["pairs"]) != N_MATCH or len(arr) != N_OPTIONS:
                issues.append("Matching: must be 10 rows and 12 options")
            if len(distract) != 2:
                issues.append("Matching: must have exactly 2 spare distractors")
            if aligned:
                issues.append(f"Matching: horizontal alignment violation at rows {aligned}")
            if len(set(p["term"] for p in m["pairs"])) != N_MATCH:
                issues.append("Matching: duplicated term in column A")
            if len(set(norm(p["def"]) for p in m["pairs"])) != N_MATCH:
                issues.append("Matching: duplicated definition")
            if set(norm(d) for d in m["distractors"]) & set(norm(p["def"]) for p in m["pairs"]):
                issues.append("Matching: distractor duplicates a correct definition")
            if len(set(norm(x) for x in arr)) != N_OPTIONS:
                issues.append("Matching: column B options not unique")

            # ---------- T/F ----------
            for i, q in enumerate(form["tf"]):
                if not isinstance(q["answer"], bool):
                    issues.append(f"TF {i+1}: answer not boolean")
                if q["answer"] is False and len(q.get("correction", "").strip()) < 12:
                    issues.append(f"TF {i+1}: missing scientific correction")
                if q["answer"] is True and len(q.get("correction", "").strip()) < 12:
                    issues.append(f"TF {i+1}: missing justification for true statement")
                if q.get("bloom") not in LOWER + HIGHER:
                    issues.append(f"TF {i+1}: bloom not set")
                if q.get("lesson") not in lessons:
                    issues.append(f"TF {i+1}: lesson tag invalid")

            # ---------- Fill ----------
            for i, q in enumerate(form["fill"]):
                if len(q.get("answer", "").strip()) < 2:
                    issues.append(f"Fill {i+1}: missing answer")
                if not re.search(r"[._{}]{4,}|\(\s*\.+\s*\)|ـ{4,}", q["text"]):
                    issues.append(f"Fill {i+1}: blank marker missing")
                if q.get("bloom") not in LOWER + HIGHER:
                    issues.append(f"Fill {i+1}: bloom not set")
                if q.get("lesson") not in lessons:
                    issues.append(f"Fill {i+1}: lesson tag invalid")

            # ---------- Essay ----------
            for i, q in enumerate(form["essay"]):
                tot = sum(x[1] for x in q.get("rubric", []))
                if tot != MARKS["essay"]:
                    issues.append(f"Essay {i+1}: rubric total {tot} != {MARKS['essay']}")
                if q.get("bloom") not in HIGHER:
                    issues.append(f"Essay {i+1}: bloom must be higher order")
                if q.get("lesson") not in lessons:
                    issues.append(f"Essay {i+1}: lesson tag invalid")
                if len(q.get("model", "").strip()) < 60:
                    issues.append(f"Essay {i+1}: missing or short model answer")
            # ---------- Case ----------
            c = form["case"]
            ctot = sum(t["marks"] for t in c.get("tasks", []))
            if ctot != MARKS["case"]:
                issues.append(f"Case: tasks total {ctot} != {MARKS['case']}")
            for t in c.get("tasks", []):
                rt = sum(x[1] for x in t.get("criteria", []))
                if rt != t["marks"]:
                    issues.append(f"Case task '{t['q'][:25]}': criteria total {rt} != {t['marks']}")
            if c.get("bloom") not in HIGHER:
                issues.append("Case: bloom must be higher order")
            if c.get("lesson") not in lessons:
                issues.append("Case: lesson tag invalid")

            # ---------- Bloom by marks ----------
            lower = higher = 0
            for q in mcq:
                if q["bloom"] in LOWER:
                    lower += MARKS["mcq"]
                else:
                    higher += MARKS["mcq"]
            lower += MARKS["matching"] * N_MATCH
            for q in form["tf"]:
                if q["bloom"] in LOWER:
                    lower += 1
                else:
                    higher += 1
            for q in form["fill"]:
                if q["bloom"] in LOWER:
                    lower += 1
                else:
                    higher += 1
            higher += MARKS["essay"] * N_ESSAY + MARKS["case"]
            total = lower + higher
            frep["bloom"] = {"lower_marks": lower, "higher_marks": higher, "total": total,
                             "lower_pct": round(lower / total * 100, 1),
                             "higher_pct": round(higher / total * 100, 1)}
            if frep["bloom"]["lower_pct"] > 40.0 or frep["bloom"]["higher_pct"] < 60.0:
                issues.append(f"Bloom imbalance: {frep['bloom']}")

            # ---------- Lesson coverage ----------
            cov = {L: 0 for L in lessons}
            for q in mcq:
                cov[q["lesson"]] += 1
            for p in m["pairs"]:
                cov[p["lesson"]] += 1
            for q in form["tf"] + form["fill"] + form["essay"]:
                cov[q["lesson"]] += 1
            cov[c["lesson"]] += 1
            frep["coverage"] = cov
            if any(v == 0 for v in cov.values()):
                issues.append(f"Coverage gap: {cov}")

            # ---------- Placeholders across all strings ----------
            blob = BLANK_RUN.sub(" ", json.dumps(form, ensure_ascii=False))
            for b in BANNED:
                if b in blob:
                    issues.append(f"Banned placeholder text found: {b}")
            if THREE_DOTS.search(blob):
                issues.append("Banned placeholder text found: ...")

            if issues:
                errors.append({"scope": f"unit {uno} form {fid}", "issues": issues})
            urep["forms"].append(frep)
            for typ, iid, tx in item_texts({"unit": uno, "forms": [form]}):
                all_items.append((typ, iid, tx, fkey))
        report["units"].append(urep)

    # ---------- Global uniqueness ----------
    seen = {}
    dups = []
    for typ, iid, tx, fkey in all_items:
        n = norm(tx)
        if typ in ("match_def",):
            k = (typ, n)
        else:
            k = (typ, n)
        if not n:
            continue
        if k in seen and seen[k][0] != iid:
            dups.append({"type": typ, "a": seen[k][0], "b": iid, "text": tx[:90]})
        else:
            seen[k] = (iid, tx)
    # near duplicates (Jaccard > 0.82) within same type across forms
    near = []
    by_type = {}
    for typ, iid, tx, _ in all_items:
        by_type.setdefault(typ, []).append((iid, tx))
    for typ, lst in by_type.items():
        for a in range(len(lst)):
            for b in range(a + 1, len(lst)):
                if lst[a][0].split("-")[1] != lst[b][0].split("-")[1] or lst[a][0].split("-")[0] != lst[b][0].split("-")[0]:
                    s = jaccard(lst[a][1], lst[b][1])
                    if s > 0.82:
                        near.append({"type": typ, "a": lst[a][0], "b": lst[b][0], "sim": round(s, 2)})
    # essay model answers (all 56 unit essays): non-empty, unique, low similarity
    models = []
    for u in units:
        for form in u["forms"]:
            for i, q in enumerate(form["essay"]):
                models.append((f"{u['unit']}-{form['id']}-E{i+1}", q.get("model", "")))
    m_seen, m_dups, m_near = {}, [], []
    for iid, tx in models:
        n = norm(tx)
        if n in m_seen:
            m_dups.append({"a": m_seen[n], "b": iid})
        else:
            m_seen[n] = iid
    for a in range(len(models)):
        for b in range(a + 1, len(models)):
            s = jaccard(models[a][1], models[b][1])
            if s > 0.82:
                m_near.append({"a": models[a][0], "b": models[b][0], "sim": round(s, 2)})
    if m_dups:
        errors.append({"scope": "essay model answers", "issues": [f"{len(m_dups)} duplicated model answers", m_dups[:8]]})
    if m_near:
        warnings.append({"scope": "essay model answers", "issues": [f"{len(m_near)} near-duplicate model pairs > 0.82", m_near[:10]]})

    total_items = len(all_items)
    uniq = total_items - len({(t, norm(x)) for t, _, x, _ in all_items})
    report["global"] = {
        "units": len(units),
        "forms": sum(len(u["forms"]) for u in units),
        "items_total": total_items,
        "exact_duplicates": dups,
        "near_duplicates": near[:40],
        "near_duplicate_count": len(near),
        "uniqueness_pct": round((1 - len(dups) / max(1, total_items)) * 100, 2),
        "essay_models": {"count": len(models), "unique": len(m_seen),
                         "duplicates": len(m_dups), "near_duplicates": len(m_near)},
    }
    if dups:
        errors.append({"scope": "global uniqueness", "issues": [f"{len(dups)} duplicated item texts", dups[:8]]})
    if near:
        warnings.append({"scope": "global similarity", "issues": [f"{len(near)} near-duplicate pairs > 0.82", near[:10]]})
    report["passed"] = len(errors) == 0
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "qa_report.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)

    print("UNITS:", report["global"]["units"], "FORMS:", report["global"]["forms"],
          "ITEMS:", total_items, "UNIQUENESS:", report["global"]["uniqueness_pct"], "%")
    print("PASSED:", report["passed"], "ERRORS:", len(errors), "WARNINGS:", len(warnings))
    for e in errors:
        print("  ERR", e["scope"], "->", e["issues"][:5])
    for w in warnings:
        print("  WARN", w["scope"], "->", w["issues"][:3])
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
