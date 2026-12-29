# -*- coding: utf-8 -*-
"""Helpers for the 10 comprehensive (full-curriculum) exam forms."""
import glob, json, os, re
from common import DATA, matching_layout, norm

COMP_DIR = os.path.join(DATA, "comp")
COMP_MARKS = {"mcq": 3, "matching": 1, "tf": 2, "fill": 2, "essay": 10, "case": 20}
COMP_COUNTS = {"mcq": 10, "match": 10, "options_B": 12, "tf": 5, "fill": 5, "essay": 2, "case_tasks": 4}
COMP_OPTIONS = 12

def form_no(form):
    return int(re.search(r"(\d+)", form["id"]).group(1))

def load_comp():
    forms = []
    for p in sorted(glob.glob(os.path.join(COMP_DIR, "form_G*.json")),
                    key=lambda x: int(re.search(r"G(\d+)", x).group(1))):
        forms.append(json.load(open(p, encoding="utf-8")))
    return forms

def comp_layout(form):
    """Deterministic 12-option layout for a comprehensive form, zero horizontal alignment."""
    return matching_layout(100 + form_no(form), "G", form["matching"])

def comp_items(forms):
    """Question-side text items of comprehensive forms, same item kinds as unit items."""
    out = []
    for form in forms:
        fid = form["id"]
        for i, q in enumerate(form["mcq"]):
            out.append(("mcq", f"{fid}-M{i+1}", q["stem"]))
        for i, p in enumerate(form["matching"]["pairs"]):
            out.append(("match_term", f"{fid}-K{i+1}", p["term"]))
            out.append(("match_def", f"{fid}-K{i+1}", p["def"]))
        for i, q in enumerate(form["tf"]):
            out.append(("tf", f"{fid}-T{i+1}", q["text"]))
        for i, q in enumerate(form["fill"]):
            out.append(("fill", f"{fid}-F{i+1}", q["text"]))
        for i, q in enumerate(form["essay"]):
            out.append(("essay", f"{fid}-E{i+1}", q["prompt"]))
        c = form["case"]
        out.append(("case", f"{fid}-C", c["title"] + " " + c["scenario"]))
        for i, t in enumerate(c["tasks"]):
            out.append(("case_task", f"{fid}-CQ{i+1}", t["q"]))
    return out
