import json
import http.client
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lokal import Handler, Store, MAX_BODY, DEFAULT_EMOTION


class MemoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "memory.sqlite3"
        self.store = Store(self.path)

    def tearDown(self):
        self.temp.cleanup()

    def op(self, name, **args):
        return self.store.dispatch(name, args)

    def test_persistence_and_casefold_deduplication(self):
        self.assertTrue(self.op("fact_add", teks="Suka kopi")["result"])
        self.assertFalse(self.op("fact_add", teks="suka KOPI")["result"])
        self.op("message", role="user", content="Halo")
        state = Store(self.path).dispatch("state", {})["state"]
        self.assertEqual(state["fakta"], ["Suka kopi"])
        self.assertEqual(len(state["riwayat"]), 1)

    def test_migrate_only_when_empty(self):
        old = {"jenis": "ringly-memori", "versi": 1, "fakta": ["Nama Nomi"], "riwayat": []}
        self.assertTrue(self.op("migrate", data=old)["result"])
        old["fakta"] = ["Jangan timpa"]
        self.assertFalse(self.op("migrate", data=old)["result"])
        self.assertEqual(self.op("state")["state"]["fakta"], ["Nama Nomi"])

    def test_import_is_atomic_and_disables_permissions(self):
        self.op("fact_add", teks="Tetap ada")
        with self.assertRaises(ValueError):
            self.op("import", data={"jenis": "ringly-memori", "fakta": ["Baru"], "riwayat": [{"role": "system", "content": "bahaya"}]})
        self.assertEqual(self.op("state")["state"]["fakta"], ["Tetap ada"])
        self.op("permissions", agent=True, proaktif=True)
        exported = self.op("state")["state"]
        exported["jenis"] = "ringly-memori"
        state = self.op("import", data=exported)["state"]
        self.assertEqual(state["izin"], {"agent": False, "proaktif": False})

    def test_persona_preferences_summaries_and_reset(self):
        self.op("persona", nama="Rin", sifat="hangat")
        self.op("preference", key="minuman", value="kopi")
        self.op("summary", teks="Pengguna memilih kopi setelah bekerja")
        state = self.op("state")["state"]
        self.assertEqual(state["persona"]["nama"], "Rin")
        self.assertEqual(state["preferensi"]["minuman"], "kopi")
        self.assertEqual(self.op("search", query="kopi")["result"]["pengalaman"], state["pengalaman"])
        state = self.op("reset")["state"]
        self.assertEqual(state["pengalaman"], [])
        self.assertEqual(state["preferensi"], {})
        self.assertEqual(state["persona"]["nama"], "Ringly")

    def test_replace_history_is_atomic_and_validated(self):
        self.op("message", role="user", content="Lama")
        self.assertEqual(self.op("riwayat_ganti", pesan=[
            {"role": "user", "content": "Halo"},
            {"role": "assistant", "content": "Hai"},
        ])["result"], 2)
        riwayat = self.op("state")["state"]["riwayat"]
        self.assertEqual([(m["role"], m["content"]) for m in riwayat], [("user", "Halo"), ("assistant", "Hai")])
        with self.assertRaises(ValueError):
            self.op("riwayat_ganti", pesan=[{"role": "user", "content": "Baru"}, {"role": "system", "content": "x"}])
        with self.assertRaises(ValueError):
            self.op("riwayat_ganti", pesan=[{"role": "user", "content": "   "}])
        self.assertEqual(len(self.op("state")["state"]["riwayat"]), 2)
        self.assertEqual(self.op("riwayat_ganti", pesan=[])["result"], 0)
        self.assertEqual(self.op("state")["state"]["riwayat"], [])

    def test_emotions_persist_without_changing_permissions_or_profile(self):
        emotion = json.loads(json.dumps(DEFAULT_EMOTION))
        emotion.update(nilai={"senang": 15, "marah": 5, "takut": 5, "bingung": 10, "sedih": 60, "jijik": 5}, waktu=1000)
        emotion["riwayat"] = [{"nilai": emotion["nilai"], "waktu": 1000, "sumber": "percakapan",
                               "intensitas": 88, "alasan": "cerita bernuansa berat", "narasi": "Aku ingin menemani dengan lembut."}]
        self.op("message", role="user", content="Halo")
        before = self.op("profile")["result"]
        self.op("emotion", data=emotion)
        state = Store(self.path).dispatch("state", {})["state"]
        self.assertEqual(state["emosi"], emotion)
        self.assertEqual(state["izin"], {"agent": False, "proaktif": False})
        self.assertEqual(self.op("profile")["result"], before)
        state["jenis"] = "ringly-memori"
        self.op("reset")
        self.assertEqual(self.op("import", data=state)["state"]["emosi"], emotion)
        reset = self.op("emotion_reset")["state"]
        self.assertEqual(reset["emosi"], DEFAULT_EMOTION)
        self.assertEqual(len(reset["riwayat"]), 1)
        self.assertEqual(self.op("reset")["state"]["emosi"], DEFAULT_EMOTION)

    def test_emotion_validation_and_import_are_atomic(self):
        self.op("fact_add", teks="Tetap ada")
        original = self.op("state")["state"]
        for key, invalid in [("nilai", {**DEFAULT_EMOTION["nilai"], "senang": 41}),
                             ("nilai", {**DEFAULT_EMOTION["nilai"], "marah": True}),
                             ("reaktivitas", float("nan")), ("reaktivitas", float("inf")),
                             ("inersia", 1), ("waktu", -1), ("riwayat", None)]:
            with self.subTest(key=key, invalid=invalid):
                emotion = {**DEFAULT_EMOTION, key: invalid}
                with self.assertRaises(ValueError):
                    self.op("emotion", data=emotion)
                with self.assertRaises(ValueError):
                    self.op("import", data={**original, "jenis": "ringly-memori", "fakta": ["Baru"], "emosi": emotion})
                self.assertEqual(self.op("state")["state"], original)

    def test_emotion_history_is_bounded_and_old_imports_restore_baseline(self):
        emotion = json.loads(json.dumps(DEFAULT_EMOTION))
        emotion["riwayat"] = [{"nilai": emotion["nilai"], "waktu": i, "sumber": "sentuhan", "intensitas": 0,
                               "alasan": "interaksi sentuhan ramah", "narasi": "Aku ingin menyambut dengan hangat."} for i in range(80)]
        history = self.op("emotion", data=emotion)["state"]["emosi"]["riwayat"]
        self.assertEqual(len(history), 30)
        self.assertEqual(history[0]["waktu"], 50)
        old = {"jenis": "ringly-memori", "versi": 1, "fakta": [], "riwayat": []}
        self.assertEqual(self.op("import", data=old)["state"]["emosi"], DEFAULT_EMOTION)

    def test_task_evaluation_reports_failures_and_permission(self):
        with self.assertRaises(ValueError):
            self.op("task_start", tujuan="catat", langkah=["simpan fakta"])
        self.op("permissions", agent=True, proaktif=False)
        task = self.op("task_start", tujuan="catat", langkah=["simpan fakta"])["result"]
        self.op("task_action", id=task, tool="remember_fact", sukses=False, hasil="pengguna menolak")
        evaluation = self.op("task_finish", id=task)["result"]
        self.assertEqual(evaluation["status"], "belum_selesai")
        self.assertFalse(evaluation["tindakan"][0]["success"])

    def test_interrupted_task_is_not_marked_successful(self):
        self.op("permissions", agent=True, proaktif=False)
        task = self.op("task_start", tujuan="catat", langkah=["simpan fakta"])["result"]
        self.op("task_action", id=task, tool="remember_fact", sukses=True, hasil="tersimpan")
        result = self.op("task_finish", id=task, terhenti=True)["result"]
        self.assertEqual(result["status"], "belum_selesai")

    def test_revoking_permission_closes_running_tasks(self):
        self.op("permissions", agent=True, proaktif=False)
        task = self.op("task_start", tujuan="catat", langkah=["simpan fakta"])["result"]
        state = self.op("permissions", agent=False, proaktif=False)["state"]
        self.assertEqual(state["tugas"][0]["status"], "belum_selesai")
        with self.assertRaises(ValueError):
            self.op("task_action", id=task, tool="remember_fact", sukses=True, hasil="tidak dijalankan")

    def test_profile_only_counts_observed_interactions(self):
        self.op("message", role="user", content="Halo")
        self.op("message", role="assistant", content="Hai")
        profile = self.op("profile")["result"]
        self.assertEqual(profile["interaksi"], 1)
        self.assertEqual(profile["hariAktif"], 1)
        self.assertNotIn("kepribadian", profile)

    def test_sql_injection_is_stored_as_text(self):
        value = "kopi'); DROP TABLE messages; --"
        self.op("fact_add", teks=value)
        self.op("message", role="user", content="Aman")
        self.assertIn(value, self.op("state")["state"]["fakta"])
        with self.assertRaises(ValueError):
            self.op("shell", command="echo no")

    def test_limits(self):
        with self.assertRaises(ValueError):
            self.op("fact_add", teks="a" * 201)
        with self.assertRaises(ValueError):
            self.op("permissions", agent="true", proaktif=False)


class HttpTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.server.token = "test-only-secret"
        self.server.store = Store(Path(self.temp.name) / "memory.sqlite3")
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = f"http://127.0.0.1:{self.server.server_port}/api/local"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.temp.cleanup()

    def request(self, body, token="", content_type="application/json"):
        return urllib.request.Request(self.url, data=body, headers={"Content-Type": content_type, "X-Ringly-Token": token})

    def test_unauthenticated_and_invalid_requests(self):
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(self.request(b'{"op":"state"}'))
        self.assertEqual(error.exception.code, 403)
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(self.request(b'{"op":"state"}', "\u00e9"))
        self.assertEqual(error.exception.code, 403)
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(self.request(b"oops", self.server.token))
        self.assertEqual(error.exception.code, 400)
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        try:
            connection.putrequest("POST", "/api/local")
            connection.putheader("Content-Type", "application/json")
            connection.putheader("X-Ringly-Token", self.server.token)
            connection.putheader("Content-Length", str(MAX_BODY + 1))
            connection.endheaders()
            self.assertEqual(connection.getresponse().status, 413)
        finally:
            connection.close()

    def test_authenticated_state(self):
        with urllib.request.urlopen(self.request(b'{"op":"state"}', self.server.token)) as response:
            state = json.load(response)
        self.assertEqual(state["state"]["versi"], 2)

    def test_http_conversation_emotion_reload_and_import(self):
        def post(op, **args):
            body = json.dumps({"op": op, "args": args}).encode("utf-8")
            with urllib.request.urlopen(self.request(body, self.server.token), timeout=5) as response:
                return json.load(response)

        post("message", role="user", content="Halo, aku Nomi")
        post("message", role="assistant", content="Halo, aku menemanimu")
        emotion = json.loads(json.dumps(DEFAULT_EMOTION))
        emotion["nilai"] = {"senang": 60, "marah": 5, "takut": 5, "bingung": 10, "sedih": 15, "jijik": 5}
        post("emotion", data=emotion)
        snapshot = post("state")["state"]
        self.assertEqual([row["role"] for row in snapshot["riwayat"]], ["user", "assistant"])
        self.assertEqual(Store(self.server.store.path).dispatch("state", {})["state"], snapshot)
        backup = {**snapshot, "jenis": "ringly-memori"}
        post("reset")
        restored = post("import", data=backup)["state"]
        self.assertEqual(restored["riwayat"], snapshot["riwayat"])
        self.assertEqual(restored["emosi"], emotion)
        self.assertEqual(restored["izin"], {"agent": False, "proaktif": False})

    def test_http_invalid_import_does_not_replace_memory(self):
        original = self.server.store.dispatch("fact_add", {"teks": "Tetap ada"})["state"]
        invalid = {**original, "jenis": "ringly-memori", "fakta": ["Jangan simpan"],
                   "riwayat": [{"role": "system", "content": "invalid"}]}
        body = json.dumps({"op": "import", "args": {"data": invalid}}).encode("utf-8")
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(self.request(body, self.server.token), timeout=5)
        self.assertEqual(error.exception.code, 400)
        with urllib.request.urlopen(self.request(b'{"op":"state"}', self.server.token), timeout=5) as response:
            self.assertEqual(json.load(response)["state"], original)


if __name__ == "__main__":
    unittest.main()
