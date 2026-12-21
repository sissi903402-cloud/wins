import json
import unittest
from pathlib import Path

from jsonschema import ValidationError, validate


ROOT = Path(__file__).resolve().parents[1]
SCHEMA = json.loads((ROOT / "schemas" / "card.schema.json").read_text(encoding="utf-8"))


def card(origin=None):
    item = {
        "id": "C1", "book_id": "B1", "chapter_id": "CH001", "type": "claim",
        "claim": "主张", "quote": "原文", "quote_start": 0, "quote_end": 2,
        "verification_status": "source_matched",
    }
    if origin is not None:
        item["content_origin"] = origin
    return item


class CardSchemaTest(unittest.TestCase):
    def test_content_origin_is_required_and_constrained(self):
        with self.assertRaises(ValidationError):
            validate(card(), SCHEMA)
        with self.assertRaises(ValidationError):
            validate(card("invented"), SCHEMA)
        for origin in ("author_view", "book_reported_fact", "ai_inference"):
            validate(card(origin), SCHEMA)

    def test_extraction_response_schema_is_strict_and_self_contained(self):
        schema = json.loads((ROOT / "schemas" / "extraction-response.schema.json").read_text(encoding="utf-8"))

        def inspect(node):
            if isinstance(node, dict):
                self.assertNotIn("$ref", node)
                if node.get("type") == "object":
                    self.assertIs(node.get("additionalProperties"), False)
                    self.assertEqual(set(node.get("properties", {})), set(node.get("required", [])))
                for value in node.values():
                    inspect(value)
            elif isinstance(node, list):
                for value in node:
                    inspect(value)

        inspect(schema)


if __name__ == "__main__":
    unittest.main()
