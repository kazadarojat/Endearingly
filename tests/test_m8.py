import base64
import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lokal import Store, PNG_MAGIC


class M8MemoryEditTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.dir = Path(self.temp.name)
        self.path = self.dir / "memory.sqlite3"
        self.store = Store(self.path)

    def tearDown(self):
        self.temp.cleanup()

    def op(self, name, **args):
        return self.store.dispatch(name, args)

    def test_fact_add_stores_source_and_time(self):
        self.assertTrue(self.op("fact_add", teks="Suka kopi", sumber="ingat")["result"])
        self.op("fact_add", teks="Tinggal di Bandung")
        info = self.op("state")["state"]["faktaInfo"]
        self.assertEqual([row["sumber"] for row in info], ["ingat", "manual"])
        self.assertTrue(all(row["waktu"] > 0 for row in info))
        with self.assertRaises(ValueError):
            self.op("fact_add", teks="Lain", sumber="system")

    def test_fact_edit_updates_deduplicates_and_rejects_missing(self):
        self.op("fact_add", teks="Suka kopi", sumber="agent")
        self.op("fact_add", teks="Suka teh")
        self.assertTrue(self.op("fact_edit", lama="suka KOPI", baru="Suka kopi susu")["result"])
        self.assertEqual(self.op("state")["state"]["fakta"], ["Suka kopi susu", "Suka teh"])
        self.assertEqual(self.op("state")["state"]["faktaInfo"][0]["sumber"], "agent")
        self.assertTrue(self.op("fact_edit", lama="Suka teh", baru="Suka kopi susu")["result"])
        self.assertEqual(self.op("state")["state"]["fakta"], ["Suka kopi susu"])
        self.assertFalse(self.op("fact_edit", lama="Tidak ada", baru="Apa saja")["result"])
        with self.assertRaises(ValueError):
            self.op("fact_edit", lama="Suka kopi susu", baru="")
        with self.assertRaises(ValueError):
            self.op("fact_edit", lama="Suka kopi susu", baru="x" * 201)

    def test_preference_edit_and_missing(self):
        self.op("preference", key="minuman", value="kopi")
        self.assertTrue(self.op("preference_edit", lama="minuman", baru="minuman", value="teh")["result"])
        self.assertEqual(self.op("state")["state"]["preferensi"], {"minuman": "teh"})
        self.assertTrue(self.op("preference_edit", lama="minuman", baru="favorit", value="teh")["result"])
        self.assertEqual(self.op("state")["state"]["preferensi"], {"favorit": "teh"})
        self.assertFalse(self.op("preference_edit", lama="tidak-ada", baru="x", value="y")["result"])

    def test_summary_edit_and_delete_by_index(self):
        self.op("summary", teks="Hari pertama")
        self.op("summary", teks="Hari kedua")
        self.assertTrue(self.op("summary_edit", indeks=1, teks="Hari kedua, diedit")["result"])
        self.assertEqual(self.op("state")["state"]["pengalaman"], ["Hari pertama", "Hari kedua, diedit"])
        self.assertTrue(self.op("summary_delete", indeks=0)["result"])
        self.assertEqual(self.op("state")["state"]["pengalaman"], ["Hari kedua, diedit"])
        self.assertFalse(self.op("summary_delete", indeks=5)["result"])
        self.assertFalse(self.op("summary_edit", indeks=True, teks="Aneh")["result"])
        self.assertFalse(self.op("summary_edit", indeks=-1, teks="Aneh")["result"])
        with self.assertRaises(ValueError):
            self.op("summary_edit", indeks=0, teks="")

    def test_riwayat_potong_truncates_from_tail(self):
        for i in range(5):
            self.op("message", role="user", content=f"Pesan {i}")
        self.assertEqual(self.op("riwayat_potong", jumlah=2)["result"], 3)
        self.assertEqual([row["content"] for row in self.op("state")["state"]["riwayat"]], ["Pesan 0", "Pesan 1"])
        self.assertEqual(self.op("riwayat_potong", jumlah=1000)["result"], 0)
        for invalid in (-1, 1001, True, "2", None):
            with self.assertRaises(ValueError):
                self.op("riwayat_potong", jumlah=invalid)

    def test_reset_creates_backup_and_retains_last_five(self):
        self.op("fact_add", teks="Penting")
        first = self.op("reset")["result"]
        self.assertIn("cadangan", first)
        backup = self.dir / "backups" / first["cadangan"]
        self.assertTrue(backup.exists())
        db = sqlite3.connect(backup)
        try:
            self.assertEqual(db.execute("SELECT text FROM facts").fetchall(), [("Penting",)])
        finally:
            db.close()
        for _ in range(7):
            self.op("reset")
        files = list((self.dir / "backups").glob("ringly-*.sqlite3"))
        self.assertEqual(len(files), 5)

    def test_reset_aborts_when_backup_fails(self):
        self.op("fact_add", teks="Tetap ada")
        (self.dir / "backups").write_text("bukan folder", encoding="utf-8")
        with self.assertRaises(sqlite3.OperationalError):
            self.op("reset")
        self.assertEqual(self.op("state")["state"]["fakta"], ["Tetap ada"])

    def test_old_database_is_migrated_in_place(self):
        old = self.dir / "old.sqlite3"
        db = sqlite3.connect(old)
        try:
            db.executescript("""
                CREATE TABLE facts (id INTEGER PRIMARY KEY, text TEXT NOT NULL, key TEXT UNIQUE NOT NULL);
                CREATE TABLE summaries (id INTEGER PRIMARY KEY, text TEXT NOT NULL);
                INSERT INTO facts(text,key) VALUES ('Lama','lama');
                INSERT INTO summaries(text) VALUES ('Ringkasan lama');
            """)
            db.commit()
        finally:
            db.close()
        state = Store(old).dispatch("state", {})["state"]
        self.assertEqual(state["faktaInfo"][0]["teks"], "Lama")
        self.assertEqual(state["faktaInfo"][0]["sumber"], "manual")
        self.assertGreater(state["faktaInfo"][0]["waktu"], 0)
        self.assertGreater(state["pengalamanInfo"][0]["waktu"], 0)
        db = sqlite3.connect(old)
        try:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone()[0], 3)
        finally:
            db.close()


class M13JournalKeepsakeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.dir = Path(self.temp.name)
        self.path = self.dir / "memory.sqlite3"
        self.store = Store(self.path)

    def tearDown(self):
        self.temp.cleanup()

    def op(self, name, **args):
        return self.store.dispatch(name, args)

    def test_journal_upsert_edit_delete_and_validation(self):
        first = self.op("journal_add", hari="2026-12-24", teks="Hari yang tenang")["result"]
        again = self.op("journal_add", hari="2026-12-24", teks="Hari yang tenang sekali")["result"]
        self.assertEqual(first, again)
        second = self.op("journal_add", hari="2026-12-25", teks="Belajar gitar")["result"]
        self.assertNotEqual(first, second)
        days = [row["hari"] for row in self.op("state")["state"]["jurnal"]]
        self.assertEqual(days, ["2026-12-25", "2026-12-24"])
        self.assertTrue(self.op("journal_edit", id=first, teks="Diedit")["result"])
        self.assertFalse(self.op("journal_edit", id=999, teks="Tidak ada")["result"])
        self.assertTrue(self.op("journal_delete", id=first)["result"])
        self.assertEqual([row["hari"] for row in self.op("state")["state"]["jurnal"]], ["2026-12-25"])
        for bad in ("2026-13-01", "25-12-2026", "", "x"):
            with self.assertRaises(ValueError):
                self.op("journal_add", hari=bad, teks="Isi")
        with self.assertRaises(ValueError):
            self.op("journal_add", hari="2026-12-25", teks="")
        with self.assertRaises(ValueError):
            self.op("journal_edit", id="1", teks="Isi")

    def test_journals_are_not_part_of_memory_export_and_reset_clears_them(self):
        self.op("journal_add", hari="2026-12-25", teks="Jurnal")
        state = self.op("state")["state"]
        exported = self.op("import", data={**state, "jenis": "ringly-memori"})["state"]
        self.assertEqual(exported["jurnal"], [])
        self.op("journal_add", hari="2026-12-25", teks="Jurnal")
        self.assertEqual(self.op("reset")["state"]["jurnal"], [])

    def test_keepsake_save_list_delete_and_limits(self):
        png = PNG_MAGIC + b"data-png-uji"
        saved = self.op("keepsake_save", nama="Senyum", data=base64.b64encode(png).decode())["result"]
        files = list((self.dir / "kenangan").glob("*.png"))
        self.assertEqual(len(files), 1)
        self.assertEqual(files[0].read_bytes(), png)
        listed = self.op("keepsake_list")["result"]
        self.assertEqual(listed[0]["nama"], "Senyum")
        self.assertEqual(listed[0]["ukuran"], len(png))
        self.assertEqual(self.op("state")["state"]["kenangan"][0]["id"], saved)
        self.assertTrue(self.op("keepsake_delete", id=saved)["result"])
        self.assertEqual(list((self.dir / "kenangan").glob("*.png")), [])
        self.assertFalse(self.op("keepsake_delete", id=saved)["result"])
        with self.assertRaises(ValueError):
            self.op("keepsake_save", nama="Bukan PNG", data=base64.b64encode(b"GIF89a").decode())
        with self.assertRaises(ValueError):
            self.op("keepsake_save", nama="Rusak", data="%%%")
        with self.assertRaises(ValueError):
            self.op("keepsake_save", nama="Terlalu besar", data=base64.b64encode(PNG_MAGIC + b"x" * (4 * 1024 * 1024)).decode())
        with self.assertRaises(ValueError):
            self.op("keepsake_delete", id="1")

    def test_keepsakes_survive_reset_and_are_trimmed(self):
        png = base64.b64encode(PNG_MAGIC + b"x").decode()
        ids = [self.op("keepsake_save", nama=f"K{i}", data=png)["result"] for i in range(32)]
        listed = self.op("keepsake_list")["result"]
        self.assertEqual(len(listed), 30)
        self.assertNotIn(ids[0], [row["id"] for row in listed])
        self.assertEqual(len(list((self.dir / "kenangan").glob("*.png"))), 30)
        self.op("reset")
        self.assertEqual(len(self.op("state")["state"]["kenangan"]), 30)


if __name__ == "__main__":
    unittest.main()
