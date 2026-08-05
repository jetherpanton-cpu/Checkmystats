"""Regenerate frontend/src/data/*.json from the Supabase SQL migrations.

The migrations remain the source of record for the taxonomy; the frontend just
ships a compiled copy. Run from anywhere:  python3 scripts/generate-data.py
"""
import ast
import collections
import json
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
MIG = ROOT / "supabase" / "migrations"
OUT = ROOT / "frontend" / "src" / "data"
OUT.mkdir(parents=True, exist_ok=True)


def sql_tuples(text):
    """Yield each (...) VALUES row as a list of Python values."""
    # Strip line comments so they can't contain stray parens/quotes.
    text = re.sub(r"--[^\n]*", "", text)
    rows = []
    for m in re.finditer(r"VALUES\s*(.*?);", text, re.S):
        blob = m.group(1)
        # Split the blob into top-level (...) groups, respecting quoted strings.
        depth, cur, in_str, i = 0, [], False, 0
        while i < len(blob):
            ch = blob[i]
            if in_str:
                if ch == "'":
                    if i + 1 < len(blob) and blob[i + 1] == "'":
                        cur.append("''")
                        i += 2
                        continue
                    in_str = False
                cur.append(ch)
            else:
                if ch == "'":
                    in_str = True
                    cur.append(ch)
                elif ch == "(":
                    depth += 1
                    if depth == 1:
                        cur = []
                        i += 1
                        continue
                    cur.append(ch)
                elif ch == ")":
                    depth -= 1
                    if depth == 0:
                        rows.append("".join(cur))
                        cur = []
                        i += 1
                        continue
                    cur.append(ch)
                else:
                    cur.append(ch)
            i += 1
    return [split_fields(r) for r in rows]


def split_fields(row):
    """Split one row body on top-level commas and coerce each field."""
    out, cur, in_str, i = [], [], False, 0
    while i < len(row):
        ch = row[i]
        if in_str:
            if ch == "'":
                if i + 1 < len(row) and row[i + 1] == "'":
                    cur.append("'")
                    i += 2
                    continue
                in_str = False
                cur.append("\x00END")
            else:
                cur.append(ch)
        else:
            if ch == "'":
                in_str = True
                cur.append("\x00STR")
            elif ch == ",":
                out.append("".join(cur))
                cur = []
            else:
                cur.append(ch)
        i += 1
    out.append("".join(cur))
    return [coerce(f) for f in out]


def coerce(f):
    f = f.strip()
    if f.startswith("\x00STR"):
        return f[len("\x00STR"):].replace("\x00END", "").strip()
    if f.upper() == "NULL":
        return None
    if re.fullmatch(r"-?\d+", f):
        return int(f)
    return f


# ── categories ────────────────────────────────────────────────────────
cats_raw = sql_tuples((MIG / "003_seed_categories.sql").read_text())
categories = [
    {"code": c, "name": n, "color": col, "sort_order": so}
    for c, n, col, so in cats_raw
]

# ── nodes ─────────────────────────────────────────────────────────────
nodes_raw = sql_tuples((MIG / "004_seed_nodes.sql").read_text())
NODE_COLS = ["id", "name", "tier", "cat", "hrs", "asmt_count",
             "edu_level", "summary", "mastery"]
nodes = []
for r in nodes_raw:
    assert len(r) == len(NODE_COLS), (len(r), r[:3])
    nodes.append(dict(zip(NODE_COLS, r)))

# ── degree_level from migration 009 ───────────────────────────────────
d009 = (MIG / "009_add_degree_level.sql").read_text()
degree = {}
for lvl, ids_blob in re.findall(
    r"degree_level\s*=\s*'(\w+)'\s*\nWHERE id IN \((.*?)\)", d009, re.S
):
    for nid in re.findall(r"'([\w]+)'", ids_blob):
        degree[nid] = lvl
for n in nodes:
    n["degree_level"] = degree.get(n["id"])
# "All remaining tier-3 nodes default to BSc"
for n in nodes:
    if n["tier"] == 3 and n["degree_level"] is None:
        n["degree_level"] = "bs"

# ── edges ─────────────────────────────────────────────────────────────
edges_raw = sql_tuples((MIG / "005_seed_edges.sql").read_text())
edges = [{"source": a, "target": b} for a, b in edges_raw]


# ── Fix 1: credential hubs (tier 3) carried degree_level='bs' wholesale, so
# "PhD in Engineering" was labelled a bachelor's. Assign each its real level;
# the two post-graduation credentials aren't degrees at all.
CRED_LEVEL = {
    "hub_bs_eng": "bs",
    "hub_ms_eng": "ms",
    "hub_phd_eng": "phd",
    "hub_pe_license": None,
    "hub_cert_eng": None,
}

# ── Fix 2: migration 009's "all remaining tier-3 nodes default to BSc" was
# aimed at careers, but careers are tier 4 — so 45 of them ended up with no
# degree_level at all. Apply the intended default at the right tier.
for n in nodes:
    if n["id"] in CRED_LEVEL:
        n["degree_level"] = CRED_LEVEL[n["id"]]
    elif n["tier"] == 4 and n["degree_level"] is None:
        n["degree_level"] = "bs"

# ── Shape each node the way the frontend consumed it from the API, so no
# component has to care that the data now ships with the bundle.
prereq_map, unlock_map = {}, {}
for e in edges:
    prereq_map.setdefault(e["target"], []).append(e["source"])
    unlock_map.setdefault(e["source"], []).append(e["target"])

out_nodes = [
    {
        "id": n["id"],
        "display_name": n["name"],
        "tier": n["tier"],
        "subject_category": n["cat"],
        "hrs": n["hrs"],
        "asmt_count": n["asmt_count"],
        "edu_level": n["edu_level"],
        "degree_level": n["degree_level"],
        "summary": n["summary"],
        "mastery": n["mastery"],
        "prerequisite_ids": prereq_map.get(n["id"], []),
        "unlocks_ids": unlock_map.get(n["id"], []),
    }
    for n in sorted(nodes, key=lambda x: (x["tier"], x["cat"], x["id"]))
]

out_cats = sorted(categories, key=lambda c: c["sort_order"])
out_edges = sorted(edges, key=lambda e: (e["source"], e["target"]))

(OUT / "categories.json").write_text(json.dumps(out_cats, indent=2) + "\n")
(OUT / "nodes.json").write_text(json.dumps(out_nodes, indent=2) + "\n")
(OUT / "edges.json").write_text(json.dumps(out_edges, indent=2) + "\n")

print("categories:", len(out_cats))
print("nodes:", len(out_nodes))
print("edges:", len(out_edges))
print("degree_level:", dict(collections.Counter(n["degree_level"] for n in out_nodes)))
print("tiers:", dict(sorted(collections.Counter(n["tier"] for n in out_nodes).items())))
