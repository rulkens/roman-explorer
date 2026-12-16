"""Unit tests of mast_inventory.py's pure parts: `npm run test:py -w @roman-explorer/data`."""

import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("mast_inventory", Path(__file__).with_name("mast_inventory.py"))
inventory = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(inventory)


def row(name, archive_id=1, time="2026-12-12T08:49:20.3040000", level="3, 4", program=1):
    return {"ArchiveFileID": archive_id, "fileSetName": name, "exposure_start_time": time,
            "productLevel": level, "program": program, "dataset_category": "skycell"}


class Since(unittest.TestCase):
    def test_takes_the_margin_off_the_latest_exposure_across_a_month_end(self):
        inventory.constants.SINCE_MARGIN_DAYS = 2
        rows = [row("a", time="2026-11-30T23:00:00.0000000"), row("b", time="2026-12-01T01:00:00.0000000")]
        self.assertEqual(inventory.since(rows), "2026-11-29")


class Merge(unittest.TestCase):
    def test_a_refetched_file_set_replaces_its_old_row_in_place_and_new_ones_append(self):
        # MAST gives a re-ingested file set a new ArchiveFileID: it must still replace the old row.
        merged = inventory.merge([row("a"), row("b", archive_id=2), row("a")], [row("b", archive_id=7), row("c")])
        self.assertEqual([(r["fileSetName"], r["ArchiveFileID"]) for r in merged], [("a", 1), ("b", 7), ("c", 1)])


class FetchAll(unittest.TestCase):
    def fetch(self, total):
        source = [row(str(index), archive_id=index) for index in range(total)]
        inventory.fetch_page = lambda conditions, offset: source[offset:offset + inventory.constants.PAGE_SIZE]
        inventory.constants.PAGE_SIZE, inventory.constants.CONCURRENCY = 5, 2
        return [r["ArchiveFileID"] for r in inventory.fetch_all([])]

    def test_stops_after_the_wave_holding_a_short_page(self):
        self.assertEqual(self.fetch(23), list(range(23)))

    def test_stops_on_an_empty_page_when_the_rows_fill_whole_pages(self):
        self.assertEqual(self.fetch(20), list(range(20)))


class Report(unittest.TestCase):
    def test_counts_only_what_the_old_inventory_lacked(self):
        old = [row("r1_p_v1_000p00x00y00_f062")]
        new = old + [
            row("r1_p_v1_000p00x00y00_f087"),  # new file set, known skycell
            row("r2_p_v1_111p11x11y11_f062", program=2),  # new skycell, new program
            row("r2_0001_wfi01_cal", level="2", program=2),  # L2: not a skycell
        ]
        text = inventory.report(old, new, 12.3)
        self.assertIn("+3 rows", text)
        self.assertIn("new skycells: 1", text)
        self.assertIn("new programs: 2", text)


if __name__ == "__main__":
    unittest.main()
