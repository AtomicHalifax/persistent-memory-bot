"""Run: python -m unittest discover learn"""
import tempfile
import unittest
from pathlib import Path

import floor1


class Floor1(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        original = floor1.MEMORY
        self.addCleanup(setattr, floor1, "MEMORY", original)
        floor1.MEMORY = Path(folder.name) / "memory.md"

    def prompt(self):
        return floor1.build_messages([])[0]["content"]

    def test_starts_empty(self):
        self.assertIn("(nothing yet)", self.prompt())

    def test_fact_survives_restart(self):
        floor1.remember("Lives in Ahmedabad")
        # empty history = a fresh start; only the file can supply the fact
        self.assertIn("Lives in Ahmedabad", self.prompt())

    @unittest.expectedFailure
    def test_new_fact_replaces_old(self):
        """Known gap, fixed on Floor 3."""
        floor1.remember("Lives in Ahmedabad")
        floor1.remember("Lives in London")
        self.assertNotIn("Ahmedabad", self.prompt())


if __name__ == "__main__":
    unittest.main()
