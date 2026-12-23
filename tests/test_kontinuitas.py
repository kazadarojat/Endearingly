import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lokal import Store, DEFAULT_EMOTION, DEFAULT_PERSONA


class ContinuityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()

    def tearDown(self):
        self.temp.cleanup()

    def fresh(self, name):
        path = Path(self.temp.name) / (name + ".sqlite3")
        return Store(path), path

    def export_state(self, store):
        state = store.dispatch("state", {})["state"]
        state["jenis"] = "ringly-memori"
        return state

    def test_relevance_only_experiences_are_searchable(self):
        store, _ = self.fresh("relevansi")
        store.dispatch("summary", {"teks": "Pengguna memilih kopi setelah bekerja"})
        store.dispatch("summary", {"teks": "Pengguna berlatih gitar kemarin"})
        hasil = store.dispatch("search", {"query": "KOPI"})["result"]["pengalaman"]
        self.assertEqual(hasil, ["Pengguna memilih kopi setelah bekerja"])
        kosong = store.dispatch("search", {"query": "renang"})["result"]["pengalaman"]
        self.assertEqual(kosong, [])

    def test_memory_continuity_20_scenarios(self):
        scenarios = []

        def run(name, fn):
            with self.subTest(skenario=name):
                scenarios.append(name)
                fn()

        def s1():
            s, p = self.fresh("s1")
            s.dispatch("fact_add", {"teks": "Suka kopi"})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["fakta"], ["Suka kopi"])

        def s2():
            s, _ = self.fresh("s2")
            self.assertTrue(s.dispatch("fact_add", {"teks": "Suka kopi"})["result"])
            self.assertFalse(s.dispatch("fact_add", {"teks": "suka KOPI"})["result"])
            self.assertEqual(s.dispatch("state", {})["state"]["fakta"], ["Suka kopi"])

        def s3():
            s, p = self.fresh("s3")
            s.dispatch("fact_add", {"teks": "Suka kopi"})
            self.assertTrue(s.dispatch("fact_delete", {"teks": "suka kopi"})["result"])
            self.assertEqual(Store(p).dispatch("state", {})["state"]["fakta"], [])

        def s4():
            s, _ = self.fresh("s4")
            s.dispatch("fact_add", {"teks": "Suka kopi"})
            s.dispatch("fact_add", {"teks": "Suka teh"})
            s.dispatch("fact_delete", {"teks": "Suka kopi"})
            self.assertEqual(s.dispatch("search", {"query": "kopi"})["result"]["fakta"], [])
            self.assertEqual(s.dispatch("search", {"query": "teh"})["result"]["fakta"], ["Suka teh"])

        def s5():
            s, p = self.fresh("s5")
            s.dispatch("preference", {"key": "minuman", "value": "kopi"})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["preferensi"], {"minuman": "kopi"})

        def s6():
            s, p = self.fresh("s6")
            s.dispatch("preference", {"key": "minuman", "value": "kopi"})
            s.dispatch("preference", {"key": "minuman", "value": "teh"})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["preferensi"]["minuman"], "teh")

        def s7():
            s, p = self.fresh("s7")
            s.dispatch("preference", {"key": "minuman", "value": "kopi"})
            self.assertTrue(s.dispatch("preference_delete", {"key": "minuman"})["result"])
            self.assertEqual(Store(p).dispatch("state", {})["state"]["preferensi"], {})

        def s8():
            s, _ = self.fresh("s8")
            self.assertFalse(s.dispatch("preference_delete", {"key": "tidak_ada"})["result"])

        def s9():
            s, p = self.fresh("s9")
            s.dispatch("summary", {"teks": "Pengguna memilih kopi setelah bekerja"})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["pengalaman"], ["Pengguna memilih kopi setelah bekerja"])

        def s10():
            s, _ = self.fresh("s10")
            s.dispatch("summary", {"teks": "Pengguna memilih kopi setelah bekerja"})
            self.assertEqual(s.dispatch("search", {"query": "kopi"})["result"]["pengalaman"], ["Pengguna memilih kopi setelah bekerja"])

        def s11():
            s, _ = self.fresh("s11")
            s.dispatch("summary", {"teks": "Pengguna memilih kopi setelah bekerja"})
            self.assertEqual(s.dispatch("search", {"query": "gitar"})["result"]["pengalaman"], [])

        def s12():
            s, _ = self.fresh("s12")
            for i in range(35):
                s.dispatch("summary", {"teks": f"Ringkasan ke-{i}"})
            data = s.dispatch("state", {})["state"]["pengalaman"]
            self.assertEqual(len(data), 30)
            self.assertEqual(data[0], "Ringkasan ke-5")

        def s13():
            s, p = self.fresh("s13")
            s.dispatch("persona", {"nama": "Rin", "sifat": "tenang dan hangat"})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["persona"], {"nama": "Rin", "sifat": "tenang dan hangat"})

        def s14():
            s, p = self.fresh("s14")
            s.dispatch("message", {"role": "user", "content": "Halo"})
            s.dispatch("message", {"role": "assistant", "content": "Hai juga"})
            rows = Store(p).dispatch("state", {})["state"]["riwayat"]
            self.assertEqual([(r["role"], r["content"]) for r in rows], [("user", "Halo"), ("assistant", "Hai juga")])

        def s15():
            s, _ = self.fresh("s15")
            s.dispatch("fact_add", {"teks": "Suka kopi"})
            s.dispatch("preference", {"key": "minuman", "value": "teh"})
            s.dispatch("summary", {"teks": "Pengalaman relevan kopi"})
            s.dispatch("persona", {"nama": "Rin", "sifat": "hangat"})
            exported = self.export_state(s)
            t, _ = self.fresh("s15t")
            restored = t.dispatch("import", {"data": exported})["state"]
            self.assertEqual(restored["fakta"], ["Suka kopi"])
            self.assertEqual(restored["preferensi"], {"minuman": "teh"})
            self.assertEqual(restored["pengalaman"], ["Pengalaman relevan kopi"])
            self.assertEqual(restored["persona"]["nama"], "Rin")
            self.assertEqual(restored["emosi"], DEFAULT_EMOTION)

        def s16():
            s, _ = self.fresh("s16")
            s.dispatch("fact_add", {"teks": "Memori lama"})
            exported = self.export_state(s)
            exported["fakta"] = ["Memori baru"]
            state = s.dispatch("import", {"data": exported})["state"]
            self.assertEqual(state["fakta"], ["Memori baru"])

        def s17():
            s, _ = self.fresh("s17")
            s.dispatch("permissions", {"agent": True, "proaktif": True})
            exported = self.export_state(s)
            state = s.dispatch("import", {"data": exported})["state"]
            self.assertEqual(state["izin"], {"agent": False, "proaktif": False})

        def s18():
            s, _ = self.fresh("s18")
            s.dispatch("fact_add", {"teks": "Tetap ada"})
            with self.assertRaises(ValueError):
                s.dispatch("import", {"data": {"jenis": "ringly-memori", "fakta": ["Baru"], "riwayat": [{"role": "system", "content": "x"}]}})
            self.assertEqual(s.dispatch("state", {})["state"]["fakta"], ["Tetap ada"])

        def s19():
            s, _ = self.fresh("s19")
            s.dispatch("fact_add", {"teks": "Akan dihapus"})
            s.dispatch("preference", {"key": "minuman", "value": "kopi"})
            s.dispatch("summary", {"teks": "Akan dihapus juga"})
            s.dispatch("message", {"role": "user", "content": "Halo"})
            s.dispatch("activity", {"jenis": "sesi", "teks": "Bangun"})
            s.dispatch("permissions", {"agent": True, "proaktif": True})
            s.dispatch("task_start", {"tujuan": "uji", "langkah": ["satu"]})
            state = s.dispatch("reset", {})["state"]
            self.assertEqual(state["fakta"], [])
            self.assertEqual(state["preferensi"], {})
            self.assertEqual(state["pengalaman"], [])
            self.assertEqual(state["riwayat"], [])
            self.assertEqual(state["aktivitas"], [])
            self.assertEqual(state["tugas"], [])
            self.assertEqual(state["izin"], {"agent": False, "proaktif": False})

        def s20():
            s, _ = self.fresh("s20")
            s.dispatch("persona", {"nama": "Rin", "sifat": "tenang"})
            emotion = json.loads(json.dumps(DEFAULT_EMOTION))
            emotion.update(nilai={"senang": 15, "marah": 5, "takut": 5, "bingung": 10, "sedih": 60, "jijik": 5}, waktu=1000)
            s.dispatch("emotion", {"data": emotion})
            state = s.dispatch("reset", {})["state"]
            self.assertEqual(state["persona"], DEFAULT_PERSONA)
            self.assertEqual(state["emosi"], DEFAULT_EMOTION)

        def s21():
            s, p = self.fresh("s21")
            s.dispatch("fact_add", {"teks": "Akan hilang"})
            s.dispatch("reset", {})
            self.assertEqual(Store(p).dispatch("state", {})["state"]["fakta"], [])

        def s22():
            s, _ = self.fresh("s22")
            s.dispatch("fact_add", {"teks": "Rahasia"})
            s.dispatch("fact_delete", {"teks": "Rahasia"})
            exported = self.export_state(s)
            t, _ = self.fresh("s22t")
            self.assertEqual(t.dispatch("import", {"data": exported})["state"]["fakta"], [])

        def s23():
            s, _ = self.fresh("s23")
            s.dispatch("preference", {"key": "minuman", "value": "kopi"})
            s.dispatch("preference_delete", {"key": "minuman"})
            exported = self.export_state(s)
            t, _ = self.fresh("s23t")
            self.assertEqual(t.dispatch("import", {"data": exported})["state"]["preferensi"], {})

        def s24():
            s, p = self.fresh("s24")
            s.dispatch("activity", {"jenis": "sesi", "teks": "Bangun"})
            s.dispatch("activity", {"jenis": "proaktif", "teks": "Saran"})
            activities = Store(p).dispatch("state", {})["state"]["aktivitas"]
            self.assertEqual([a["jenis"] for a in activities], ["sesi", "proaktif"])

        for name, fn in [
            ("01 ingat fakta persisten", s1),
            ("02 duplikasi fakta diabaikan", s2),
            ("03 lupa fakta tetap hilang setelah buka ulang", s3),
            ("04 lupa fakta hilang dari pencarian", s4),
            ("05 preferensi persisten", s5),
            ("06 koreksi preferensi dipakai sesi berikutnya", s6),
            ("07 lupa preferensi", s7),
            ("08 lupa preferensi tak ada", s8),
            ("09 pengalaman persisten", s9),
            ("10 pengalaman relevan ditemukan", s10),
            ("11 pengalaman tak relevan tidak ditemukan", s11),
            ("12 pengalaman dibatasi 30", s12),
            ("13 persona persisten", s13),
            ("14 riwayat pesan persisten", s14),
            ("15 impor/impor ulang lengkap", s15),
            ("16 impor mengganti memori lama", s16),
            ("17 impor menonaktifkan izin", s17),
            ("18 impor tidak valid atomik", s18),
            ("19 reset menghapus semua", s19),
            ("20 reset memulihkan persona dan emosi", s20),
            ("21 reset tetap kosong setelah buka ulang", s21),
            ("22 fakta terhapus tidak ikut ekspor", s22),
            ("23 preferensi terhapus tidak ikut ekspor", s23),
            ("24 aktivitas persisten", s24),
        ]:
            run(name, fn)
        self.assertGreaterEqual(len(scenarios), 20)


if __name__ == "__main__":
    unittest.main()
