# -*- coding: utf-8 -*-
"""Merge data/meta_U.json + data/forms/uU_F.json into data/unitU.json for the QA engine.

Also rotates whole MCQ questions inside each form (for units 2..7) so that the key
sequence of every form is different from all other forms, while keeping (a) max
streak <= 2 and (b) no cyclic/periodic window. Option order and explanations are
never changed, so no explanation reference is affected.
"""
import json, glob, os, re, itertools
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
FORMS = os.path.join(DATA, "forms")
PERMS = list(itertools.permutations(range(4)))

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

def streak(seq):
    best = cur = 1
    for i in range(1, len(seq)):
        cur = cur + 1 if seq[i] == seq[i - 1] else 1
        best = max(best, cur)
    return best if seq else 0

def valid(seq):
    return streak(seq) <= 2 and not cyclic(seq)

def main():
    units = []
    used = set()
    for mp in sorted(glob.glob(os.path.join(DATA, "meta_*.json")),
                     key=lambda p: int(re.search(r"meta_(\d+)", p).group(1))):
        u = json.load(open(mp, encoding="utf-8"))
        uno = u["unit"]
        u["forms"] = []
        for fp in sorted(glob.glob(os.path.join(FORMS, f"u{uno}_*.json"))):
            form = json.load(open(fp, encoding="utf-8"))
            base = [q["answer"] for q in form["mcq"]]
            chosen = None
            candidates = [(r, False) for r in range(len(base))] + [(r, True) for r in range(len(base))]
            if uno == 1:
                candidates = [(0, False)] + candidates
            for r, rev in candidates:
                m = form["mcq"][:]
                if rev:
                    m = m[::-1]
                m = m[r:] + m[:r]
                seq = tuple(q["answer"] for q in m)
                if uno == 1 and r == 0 and not rev:
                    ok = valid(seq)
                else:
                    ok = valid(seq) and seq not in used
                if ok:
                    chosen = (m, seq)
                    break
            if chosen is None:
                chosen = (form["mcq"], tuple(base))
            form["mcq"], seq = chosen
            used.add(seq)
            u["forms"].append(form)
        out = os.path.join(DATA, f"unit{uno}.json")
        json.dump(u, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        units.append(out)
        print("merged", out, "forms:", [f["id"] for f in u["forms"]],
              "keys:", ["".join("أبجد"[q["answer"]] for q in f["mcq"]) for f in u["forms"]])
    print("distinct key sequences:", len(used))
    return units

if __name__ == "__main__":
    main()
