#!/usr/bin/env python3
"""Calibrate .size-limit.json budgets against real brotlied build sizes.

Re-run whenever components change materially:

    npm run build
    npx size-limit --json > /tmp/size.json
    python3 scripts/calibrate_size_limits.py /tmp/size.json

Rule:
  - Budgets under 70% utilization (loose) are retightened to ~83% utilization
    (new_limit = ceil(actual * 1.20 / 250) * 250 bytes), rounded to 0.25 KB.
  - Budgets at 70-95% utilization are already well-calibrated -> unchanged.
  - A Themes budget for dist/themes.esm.js is added if missing.

Reads ./.size-limit.json + the size-limit --json dump path (argv[1], defaults
to ./size.json), writes the calibrated .size-limit.json back (preserving
entry order), and prints a diff summary.
"""
import json
import math
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CURRENT = os.path.join(ROOT, ".size-limit.json")
MEASURED = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "size.json")

LOOSE_THRESHOLD = 0.70
TARGET = 1.20
STEP = 250
THEMES_ACTUAL = 5271  # brotlied bytes of dist/themes.esm.js at calibration time


def calibrate_bytes(actual_bytes):
    return int(math.ceil(actual_bytes * TARGET / STEP) * STEP)


def bytes_to_kb_str(b):
    kb = b / 1000.0
    s = f"{kb:.2f}".rstrip("0").rstrip(".")
    return f"{s} KB"


def main():
    cur = json.load(open(CURRENT))
    measured = {d["name"]: d for d in json.load(open(MEASURED))}
    changed, unchanged, new_entries = [], [], []
    for entry in cur:
        name = entry["name"]
        m = measured.get(name)
        if not m:
            continue
        actual, cur_limit = m["size"], m["sizeLimit"]
        util = actual / cur_limit if cur_limit else 0
        if util < LOOSE_THRESHOLD:
            new_bytes = calibrate_bytes(actual)
            entry["limit"] = bytes_to_kb_str(new_bytes)
            changed.append((name, actual, cur_limit, new_bytes, util, actual / new_bytes))
        else:
            unchanged.append((name, actual, cur_limit, util))
    if not any(e["name"] == "Themes" for e in cur):
        lim = calibrate_bytes(THEMES_ACTUAL)
        cur.append({"name": "Themes", "path": "./dist/themes.esm.js", "limit": bytes_to_kb_str(lim)})
        new_entries.append(("Themes", THEMES_ACTUAL, lim, THEMES_ACTUAL / lim))
    json.dump(cur, open(CURRENT, "w"), indent=2)
    open(CURRENT, "a").write("\n")
    print(f"tightened {len(changed)} loose budgets; unchanged {len(unchanged)}; added {len(new_entries)}; total {len(cur)}")


if __name__ == "__main__":
    main()
