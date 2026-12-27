#!/bin/sh
# Download Rickards' missing-curvature data files into ref/full/ as JSON
# ({R, quad, quart, count, max, le1e9}). About 450 MB; not committed.
set -eu
cd "$(dirname "$0")/.."
mkdir -p ref/full
gh api repos/JamesRickards-Canada/Apollonian-Missing-Curvatures/contents/Data --jq '.[].name' |
while read -r f; do
  curl -sL "https://raw.githubusercontent.com/JamesRickards-Canada/Apollonian-Missing-Curvatures/main/Data/$f" |
    python3 -I -c '
import sys, json, ast
name, out = sys.argv[1], sys.argv[2]
lines = [l.strip() for l in sys.stdin if l.strip()]
R = ast.literal_eval(lines[0]); quad = ast.literal_eval(lines[1]); quart = ast.literal_eval(lines[2])
allv = sorted(v for l in lines[3:] for v in ast.literal_eval(l))
json.dump({"file": name, "R": R, "quad": quad, "quart": quart, "count": len(allv),
           "max": allv[-1] if allv else None, "le1e9": [v for v in allv if v <= 10**9]}, open(out, "w"))
' "$f" "ref/full/$f.json"
done
