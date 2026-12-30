#!/usr/bin/env python3
"""Writes how many DIFFERENT words there are into public/data/years.config.json:
`differentWords` for each year, and for the whole site at the top. The site shows
these numbers, never the number of weekly slots, because words come round again for
revision. Letters and sounds in Reception are not counted as words.

Run from the repo root after the word lists change:
    python3 scripts/count_words.py
A test fails if the numbers are out of date."""
import json
from pathlib import Path

data = Path(__file__).resolve().parent.parent / "public/data"
path = data / "years.config.json"
config = json.loads(path.read_text())
everything = set()
for year in config["years"]:
    entries = json.loads((data / year["slug"] / "words.json").read_text())
    words = {e["word"].lower() for e in entries if e.get("word")}
    year["wordCount"] = len(entries)
    year["differentWords"] = len(words)
    everything |= words
    print(year["slug"], len(words))
config["differentWords"] = len(everything)
path.write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n")
print("whole site", len(everything))
