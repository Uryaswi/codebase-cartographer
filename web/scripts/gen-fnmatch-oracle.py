"""Regenerate tests/fixtures/fnmatch-oracle.json (Python fnmatch answers).

The TS port in src/lib/analysis/globs.ts must agree with every case
(tests/unit/analysis/globs-oracle.test.ts).
Run: python3 scripts/gen-fnmatch-oracle.py
"""

import fnmatch
import json
import random

rng = random.Random(15122026)
GLOB = list("[]!-^\\az*?/&.")
PATH = list("az-]^[!\\/.&")
cases = []
for _ in range(4000):
    pattern = "".join(rng.choice(GLOB) for _ in range(rng.randint(1, 8)))
    if rng.random() < 0.5:
        path = "".join(rng.choice(PATH) for _ in range(rng.randint(0, 6)))
    else:  # derive the path from the pattern, so many cases match
        path = "".join(
            "".join(rng.choice(PATH) for _ in range(rng.randint(0, 2)))
            if c == "*"
            else rng.choice(PATH)
            if c == "?"
            else c
            for c in pattern
        )
    cases.append([pattern, path, fnmatch.fnmatchcase(path, pattern)])
with open("tests/fixtures/fnmatch-oracle.json", "w") as f:
    json.dump(cases, f, separators=(",", ":"))
print(f"{len(cases)} cases, {sum(c[2] for c in cases)} matches")
