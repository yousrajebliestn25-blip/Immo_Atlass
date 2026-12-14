"""Validates the seed dataset and copies it from the frontend mock to the Laravel seeders.
Edit frontend/src/mock/seed.json, then run: python3 tools/gen_seed.py
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "frontend/src/mock/seed.json"
TARGET = ROOT / "backend/database/data/seed.json"
TYPES = {"apartment", "villa", "riad", "commercial"}

data = json.loads(SOURCE.read_text(encoding="utf-8"))
cities = {c["slug"] for c in data["cities"] if c["country_code"] == "MA"}
errors = [f"city {c['slug']}: not in Morocco" for c in data["cities"] if c["slug"] not in cities]
for p in data["properties"]:
    checks = {
        "unknown property type": p["property_type"] in TYPES,
        "city not in Morocco": p["city"] in cities,
        "price not in MAD": p["currency"] == "MAD",
        "coordinates outside Morocco": 20.7 <= p["latitude"] <= 36 and -17.2 <= p["longitude"] <= -0.9,
    }
    errors += [f"{p['reference']}: {message}" for message, ok in checks.items() if not ok]

if errors:
    raise SystemExit("\n".join(errors))
TARGET.write_bytes(SOURCE.read_bytes())
print("synced", len(data["properties"]), "properties")
