# -*- coding: utf-8 -*-
"""Shared helpers: data loading, deterministic matching layout, Arabic normalisation, marks."""
import json, glob, os, re, random, itertools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "output")

LETTERS = ["أ", "ب", "جـ", "د"]
LOWER = ["تذكر", "فهم"]
HIGHER = ["تطبيق", "تحليل", "تقويم", "تصميم"]

MARKS = {"mcq": 2, "matching": 1, "tf": 1, "fill": 1, "essay": 5, "case": 12}
N_MCQ = 5
N_TF = 4
N_FILL = 4
N_ESSAY = 2
N_MATCH = 10
N_OPTIONS = 12

AR_DIAC = re.compile(r"[\u064B-\u0652\u0640]")


def norm(s: str) -> str:
    s = AR_DIAC.sub("", s or "")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^\w\u0600-\u06FF]+", " ", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def words(s: str) -> int:
    return len([w for w in re.split(r"\s+", (s or "").strip()) if w])


def load_units():
    units = []
    for f in sorted(glob.glob(os.path.join(DATA, "unit*.json")),
                    key=lambda p: int(re.search(r"unit(\d+)", p).group(1))):
        with open(f, encoding="utf-8") as fh:
            units.append(json.load(fh))
    return units


def matching_layout(unit_no: int, form_id: str, matching: dict):
    """Deterministically place 12 column-B options for 10 column-A rows.

    Guarantee: the correct option for row i is NEVER at position i (zero horizontal alignment).
    Returns (options_texts, key_positions, distractor_positions).
    """
    pairs = matching["pairs"]
    opts = [p["def"] for p in pairs] + list(matching["distractors"])
    assert len(pairs) == N_MATCH and len(matching["distractors"]) == 2 and len(opts) == N_OPTIONS
    seed = unit_no * 1000 + ord(form_id)
    rng = random.Random(seed)
    for _ in range(20000):
        arr = opts[:]
        rng.shuffle(arr)
        pos = {t: i for i, t in enumerate(arr)}
        if all(pos[p["def"]] != i for i, p in enumerate(pairs)):
            key = [pos[p["def"]] for p in pairs]
            distract = [i for i, t in enumerate(arr) if t in matching["distractors"]]
            return arr, key, distract
    raise RuntimeError("matching layout failed")


def item_texts(unit):
    """All human-visible item texts in a form (for uniqueness checks)."""
    out = []
    for form in unit["forms"]:
        fid = form["id"]
        for i, q in enumerate(form["mcq"]):
            out.append(("mcq", f"{unit['unit']}-{fid}-M{i+1}", q["stem"]))
        for i, p in enumerate(form["matching"]["pairs"]):
            out.append(("match_term", f"{unit['unit']}-{fid}-K{i+1}", p["term"]))
            out.append(("match_def", f"{unit['unit']}-{fid}-K{i+1}", p["def"]))
        for i, q in enumerate(form["tf"]):
            out.append(("tf", f"{unit['unit']}-{fid}-T{i+1}", q["text"]))
        for i, q in enumerate(form["fill"]):
            out.append(("fill", f"{unit['unit']}-{fid}-F{i+1}", q["text"]))
        for i, q in enumerate(form["essay"]):
            out.append(("essay", f"{unit['unit']}-{fid}-E{i+1}", q["prompt"]))
        c = form["case"]
        out.append(("case", f"{unit['unit']}-{fid}-C", c["title"] + " " + c["scenario"]))
    return out
