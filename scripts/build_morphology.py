#!/usr/bin/env python3
"""Builds public/data/morphology.json: for words in the programme made by adding
a prefix or suffix to another programme word, the pieces and the spelling rule,
e.g. "happiness": {"p": ["happy", "ness"], "r": "change the y to i"}.
Word builder (src/components/games/WordBuilder.jsx) reads it.

Run from the repo root after the word lists change:
    python3 scripts/build_morphology.py
Words are only split when the root is itself a word in the lists. Look through
the output: anything that is not really built that way (corner is not corn + er)
goes in NOT_BUILT below."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
vocab = set(json.loads((root / "public/data/vocab.json").read_text())["words"])

# Roots do not have to be taught words, only real ones (walk + ing). The macOS
# dictionary stands in for a word list; it is only used when this runs.
DICTIONARY = Path("/usr/share/dict/words")
english = {w.strip() for w in DICTIONARY.read_text().split() if w.islower()} if DICTIONARY.exists() else set()
real = vocab | english

# Suffixes whose look-alikes (corner, paper, number) are too common to trust a
# dictionary root, so the root has to be a word in the lists.
LISTED_ROOT_ONLY = {"er", "est", "en", "al", "y", "ish", "ive", "ity", "ation"}

PREFIXES = ["un", "dis", "mis", "re", "pre", "sub", "inter", "super", "anti", "auto", "non", "over", "under", "out", "fore", "de", "in", "im", "il", "ir"]
SUFFIXES = ["ing", "ed", "er", "est", "ly", "ness", "ful", "less", "ment", "able", "ible", "ous", "ation", "ity", "ish", "en", "ive", "al", "y", "s", "es"]

# Looks like a built word but is not one.
NOT_BUILT = set("""
accord according alway always beauti beautiful ceiling clothes curious dramatically ear early enormous environment famous
forcible gently hideous humorous immediate improve increase incredible individual information innocent instead intercity
legible many mission mischievous miss morning nobly outrageous phonics possible recent recommend refresh regular relevant
remember reply says scared shoulder simply string subheading superman thanks they towards tried various vegetable vigorous
visible wary weary comically decent definite describe partial mourning desperate determined device devise dependable depend
anonymous antibiotic antidote automate automatically chaos compliment credible decide deferred deferring departure descend
descent dissent energetically feasible feebly flexible glamorous goes gorgeous gullible heroically immersion impression
incredibly inferred inferring interest interfere invincible lyrics magically missed odorous pass precede predictable
prefer ravenous recognise reins remarkable replaceable reversible revision rigorous scientifically scissors spacious specifically
submission substance subtract subtraction supervise tangible tragically unbearable understandable responsible
""".split())

VOWELS = "aeiou"


def roots_for(base, suffix):
    """Ways the part before a suffix can be a word, with the rule each uses."""
    out = []
    if base.endswith("i"):
        out.append((base[:-1] + "y", "change the y to i"))
    if len(base) > 2 and base[-1] == base[-2] and base[-1] not in VOWELS:
        out.append((base[:-1], "double the last letter"))
    out.append((base, None))
    out.append((base + "e", "drop the e"))
    if base.endswith("v") and suffix in ("s", "es"):
        out.append((base[:-1] + "f", "change f to v"))
        out.append((base[:-1] + "fe", "change f to v"))
    return out


def split_suffix(word):
    for suffix in SUFFIXES:
        if len(word) <= len(suffix) + 2 or not word.endswith(suffix):
            continue
        base = word[: -len(suffix)]
        for rootword, rule in roots_for(base, suffix):
            if (rootword in vocab or (rootword in real and suffix not in LISTED_ROOT_ONLY)) and len(rootword) >= 3 and rootword != word:
                if suffix in ("s", "es") and suffix == "s" and rootword.endswith(("s", "x", "z", "ch", "sh")):
                    continue
                if suffix == "es" and not rootword.endswith(("s", "x", "z", "ch", "sh", "o", "y")):
                    continue
                if suffix == "y" and rule not in (None, "double the last letter"):
                    continue
                return rootword, suffix, rule
    return None


def split_prefix(word):
    for prefix in PREFIXES:
        if word.startswith(prefix) and word[len(prefix):] in real and len(word) - len(prefix) >= 3:
            return prefix, word[len(prefix):]
    return None


out = {}
for word in sorted(vocab):
    if " " in word or "'" in word or "-" in word or word in NOT_BUILT:
        continue
    parts = None
    rule = None
    s = split_suffix(word)
    if s:
        rootword, suffix, rule = s
        parts = [rootword, suffix]
        p = None if rootword in vocab else split_prefix(rootword)
        if p:
            parts = [p[0], p[1], suffix]
    else:
        p = split_prefix(word)
        if p:
            parts = [p[0], p[1]]
    if parts:
        out[word] = {"p": parts, **({"r": rule} if rule else {})}

(root / "public/data/morphology.json").write_text(json.dumps(out, separators=(",", ":"), sort_keys=True) + "\n")
print(f"{len(out)} words written to public/data/morphology.json")
