import argparse
import hmac
import json
import os
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


MAX_BODY = 64 * 1024 * 1024
DEFAULT_PERSONA = {"nama": "Ringly", "sifat": "hangat, ceria, sedikit jahil, perhatian"}
EMOTIONS = ("senang", "marah", "takut", "bingung", "sedih", "jijik")
DEFAULT_EMOTION = {"nilai": {"senang": 40, "marah": 8, "takut": 10, "bingung": 18, "sedih": 16, "jijik": 8},
                   "reaktivitas": 1, "inersia": 0.45, "waktu": 0, "riwayat": []}


def text(value, limit=200):
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError("Teks kosong atau terlalu panjang")
    return " ".join(value.split())


def emotion_values(value):
    if not isinstance(value, dict) or set(value) != set(EMOTIONS):
        raise ValueError("Enam emosi harus tersedia")
    if any(type(v) is not int or not 0 <= v <= 100 for v in value.values()) or sum(value.values()) != 100:
        raise ValueError("Total emosi harus 100 persen")
    return {k: value[k] for k in EMOTIONS}


def emotion_number(value, low, high):
    if type(value) not in (int, float) or not low <= value <= high:
        raise ValueError("Nilai emosi tidak valid")
    return value


def clean_emotion(value):
    if not isinstance(value, dict) or not isinstance(value.get("riwayat"), list):
        raise ValueError("Keadaan emosi tidak valid")
    history = []
    for row in value["riwayat"][-30:]:
        if not isinstance(row, dict) or row.get("sumber") not in ("percakapan", "sentuhan"):
            raise ValueError("Riwayat emosi tidak valid")
        history.append({"nilai": emotion_values(row.get("nilai")), "waktu": emotion_number(row.get("waktu"), 0, 4102444800000),
                        "sumber": row["sumber"], "intensitas": emotion_number(row.get("intensitas"), 0, 100),
                        "alasan": text(row.get("alasan"), 300), "narasi": text(row.get("narasi"), 300)})
    return {"nilai": emotion_values(value.get("nilai")), "reaktivitas": emotion_number(value.get("reaktivitas"), 0.25, 2),
            "inersia": emotion_number(value.get("inersia"), 0, 0.9), "waktu": emotion_number(value.get("waktu"), 0, 4102444800000),
            "riwayat": history}


def clean_state(value):
    if not isinstance(value, dict) or value.get("jenis") != "ringly-memori":
        raise ValueError("Bukan ekspor memori Ringly")
    if value.get("versi", 1) not in (1, 2):
        raise ValueError("Versi memori tidak didukung")
    facts, messages = value.get("fakta"), value.get("riwayat")
    if not isinstance(facts, list) or not isinstance(messages, list):
        raise ValueError("Fakta dan riwayat harus berupa daftar")
    facts = list(dict.fromkeys(text(f) for f in facts))[-100:]
    clean_messages = []
    for m in messages[-1000:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
            raise ValueError("Pesan tidak valid")
        stamp = m.get("waktu", time.time() * 1000)
        if type(stamp) not in (int, float) or not 0 <= stamp <= 4102444800000:
            raise ValueError("Waktu pesan tidak valid")
        clean_messages.append({"role": m["role"], "content": text(m.get("content"), 16000), "waktu": stamp})
    prefs = value.get("preferensi", {})
    if not isinstance(prefs, dict) or len(prefs) > 50:
        raise ValueError("Preferensi tidak valid")
    prefs = {text(k, 60): text(v, 300) for k, v in prefs.items()}
    persona = value.get("persona", DEFAULT_PERSONA)
    if not isinstance(persona, dict):
        raise ValueError("Persona tidak valid")
    persona = {"nama": text(persona.get("nama"), 40), "sifat": text(persona.get("sifat"), 300)}
    summaries = value.get("pengalaman", [])
    if not isinstance(summaries, list):
        raise ValueError("Ringkasan tidak valid")
    summaries = [text(s, 2000) for s in summaries[-30:]]
    activities = value.get("aktivitas", [])
    if not isinstance(activities, list):
        raise ValueError("Aktivitas tidak valid")
    clean_activities = []
    for a in activities[-500:]:
        if not isinstance(a, dict) or a.get("jenis") not in ("obrolan", "proaktif", "tool", "sesi"):
            raise ValueError("Jenis aktivitas tidak valid")
        stamp = a.get("waktu")
        if type(stamp) not in (int, float) or not 0 <= stamp <= 4102444800000:
            raise ValueError("Waktu aktivitas tidak valid")
        clean_activities.append({"jenis": a["jenis"], "teks": text(a.get("teks"), 500), "waktu": stamp})
    return {"fakta": facts, "riwayat": clean_messages, "preferensi": prefs, "persona": persona,
            "pengalaman": summaries, "aktivitas": clean_activities, "emosi": clean_emotion(value.get("emosi", DEFAULT_EMOTION))}


class Store:
    def __init__(self, path):
        self.path = str(path)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS facts (id INTEGER PRIMARY KEY, text TEXT NOT NULL, key TEXT UNIQUE NOT NULL);
                CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, role TEXT NOT NULL, content TEXT NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS summaries (id INTEGER PRIMARY KEY, text TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS activities (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, text TEXT NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, goal TEXT NOT NULL, plan TEXT NOT NULL, status TEXT NOT NULL, evaluation TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS actions (id INTEGER PRIMARY KEY, task INTEGER NOT NULL, tool TEXT NOT NULL, success INTEGER NOT NULL, result TEXT NOT NULL);
                PRAGMA user_version=2;
            """)

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=5)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def snapshot(self, db):
        settings = {r["key"]: json.loads(r["value"]) for r in db.execute("SELECT * FROM settings")}
        return {"versi": 2, "fakta": [r["text"] for r in db.execute("SELECT * FROM facts ORDER BY id")],
                "riwayat": [{"role": r["role"], "content": r["content"], "waktu": r["stamp"]}
                            for r in db.execute("SELECT * FROM messages ORDER BY id")],
                "preferensi": settings.get("preferensi", {}), "persona": settings.get("persona", DEFAULT_PERSONA),
                "izin": settings.get("izin", {"agent": False, "proaktif": False}),
                "emosi": settings.get("emosi", DEFAULT_EMOTION),
                "pengalaman": [r["text"] for r in db.execute("SELECT * FROM summaries ORDER BY id")],
                "aktivitas": [{"jenis": r["kind"], "teks": r["text"], "waktu": r["stamp"]}
                              for r in db.execute("SELECT * FROM activities ORDER BY id")],
                "tugas": [dict(r) for r in db.execute("SELECT * FROM tasks ORDER BY id DESC LIMIT 20")]}

    def setting(self, db, key, value):
        db.execute("INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                   (key, json.dumps(value, ensure_ascii=False)))

    def trim(self, db, table, limit):
        db.execute(f"DELETE FROM {table} WHERE id NOT IN (SELECT id FROM {table} ORDER BY id DESC LIMIT ?)", (limit,))

    def activity(self, db, kind, content):
        db.execute("INSERT INTO activities(kind,text,stamp) VALUES (?,?,?)", (kind, content, time.time() * 1000))
        self.trim(db, "activities", 500)

    def replace(self, db, state):
        for table in ("facts", "messages", "summaries", "activities", "actions", "tasks"):
            db.execute(f"DELETE FROM {table}")
        db.execute("DELETE FROM settings")
        for f in state["fakta"]:
            db.execute("INSERT OR IGNORE INTO facts(text,key) VALUES (?,?)", (f, f.casefold()))
        for m in state["riwayat"]:
            db.execute("INSERT INTO messages(role,content,stamp) VALUES (?,?,?)", (m["role"], m["content"], m["waktu"]))
        for s in state["pengalaman"]:
            db.execute("INSERT INTO summaries(text) VALUES (?)", (s,))
        for a in state["aktivitas"]:
            db.execute("INSERT INTO activities(kind,text,stamp) VALUES (?,?,?)", (a["jenis"], a["teks"], a["waktu"]))
        self.setting(db, "preferensi", state["preferensi"])
        self.setting(db, "persona", state["persona"])
        self.setting(db, "emosi", state.get("emosi", DEFAULT_EMOTION))

    def profile(self, db):
        cutoff = (time.time() - 30 * 86400) * 1000
        stamps = [r[0] for r in db.execute("SELECT stamp FROM messages WHERE role='user' AND stamp >= ?", (cutoff,))]
        hours = {}
        for stamp in stamps:
            hour = datetime.fromtimestamp(stamp / 1000).strftime("%H")
            hours[hour] = hours.get(hour, 0) + 1
        return {"sumber": "hanya waktu interaksi lokal 30 hari terakhir; bukan prediksi kesehatan atau kepribadian",
                "interaksi": len(stamps), "hariAktif": len({datetime.fromtimestamp(s / 1000).date() for s in stamps}),
                "jamAktif": sorted(hours.items(), key=lambda x: (-x[1], x[0]))[:3]}

    def dispatch(self, op, args):
        if not isinstance(args, dict):
            raise ValueError("Argumen harus berupa objek")
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            result = None
            if op == "state":
                pass
            elif op in ("import", "migrate"):
                state = clean_state(args.get("data"))
                used = any(db.execute(f"SELECT 1 FROM {t} LIMIT 1").fetchone() for t in ("facts", "messages", "settings", "summaries", "activities", "tasks"))
                if op == "import" or not used:
                    self.replace(db, state)
                    result = True
                else:
                    result = False
            elif op == "fact_add":
                f = text(args.get("teks"))
                result = db.execute("INSERT OR IGNORE INTO facts(text,key) VALUES (?,?)", (f, f.casefold())).rowcount > 0
                self.trim(db, "facts", 100)
            elif op == "fact_delete":
                f = text(args.get("teks"))
                result = db.execute("DELETE FROM facts WHERE key=?", (f.casefold(),)).rowcount > 0
            elif op == "message":
                role, content = args.get("role"), text(args.get("content"), 16000)
                if role not in ("user", "assistant"):
                    raise ValueError("Peran pesan tidak valid")
                db.execute("INSERT INTO messages(role,content,stamp) VALUES (?,?,?)", (role, content, time.time() * 1000))
                self.trim(db, "messages", 1000)
                if role == "user":
                    self.activity(db, "obrolan", "Pesan pengguna")
            elif op == "preference":
                key, value = text(args.get("key"), 60), text(args.get("value"), 300)
                prefs = self.snapshot(db)["preferensi"]
                if key not in prefs and len(prefs) >= 50:
                    raise ValueError("Batas 50 preferensi tercapai")
                prefs[key] = value
                self.setting(db, "preferensi", prefs)
            elif op == "preference_delete":
                key = text(args.get("key"), 60)
                prefs = self.snapshot(db)["preferensi"]
                result = key in prefs
                prefs.pop(key, None)
                self.setting(db, "preferensi", prefs)
            elif op == "persona":
                self.setting(db, "persona", {"nama": text(args.get("nama"), 40), "sifat": text(args.get("sifat"), 300)})
            elif op == "emotion":
                self.setting(db, "emosi", clean_emotion(args.get("data")))
            elif op == "emotion_reset":
                self.setting(db, "emosi", DEFAULT_EMOTION)
            elif op == "summary":
                db.execute("INSERT INTO summaries(text) VALUES (?)", (text(args.get("teks"), 2000),))
                self.trim(db, "summaries", 30)
            elif op == "permissions":
                if type(args.get("agent")) is not bool or type(args.get("proaktif")) is not bool:
                    raise ValueError("Izin tidak valid")
                self.setting(db, "izin", {"agent": args["agent"], "proaktif": args["proaktif"]})
                if not args["agent"]:
                    db.execute("UPDATE tasks SET status='belum_selesai',evaluation=? WHERE status='berjalan'",
                               (json.dumps({"status": "belum_selesai", "catatan": "Izin agent dicabut"}),))
            elif op == "activity":
                if args.get("jenis") not in ("sesi", "proaktif"):
                    raise ValueError("Jenis aktivitas tidak diizinkan")
                self.activity(db, args["jenis"], text(args.get("teks"), 500))
            elif op == "search":
                query = text(args.get("query"), 200).casefold()
                result = {"fakta": [r[0] for r in db.execute("SELECT text FROM facts") if query in r[0].casefold()][:10],
                          "pengalaman": [r[0] for r in db.execute("SELECT text FROM summaries ORDER BY id DESC") if query in r[0].casefold()][:5]}
            elif op == "profile":
                result = self.profile(db)
            elif op in ("task_start", "task_action", "task_finish"):
                if not self.snapshot(db)["izin"]["agent"]:
                    raise ValueError("Mode agent belum diizinkan")
                if op == "task_start":
                    goal, plan = text(args.get("tujuan"), 300), args.get("langkah")
                    if not isinstance(plan, list) or not 1 <= len(plan) <= 6:
                        raise ValueError("Rencana harus memiliki 1 sampai 6 langkah")
                    plan = [text(p, 300) for p in plan]
                    result = db.execute("INSERT INTO tasks(goal,plan,status,evaluation) VALUES (?,?,'berjalan','')", (goal, json.dumps(plan, ensure_ascii=False))).lastrowid
                else:
                    task = args.get("id")
                    if type(task) is not int or not db.execute("SELECT 1 FROM tasks WHERE id=? AND status='berjalan'", (task,)).fetchone():
                        raise ValueError("Tugas aktif tidak ditemukan")
                    if op == "task_action":
                        tool = text(args.get("tool"), 60)
                        if type(args.get("sukses")) is not bool:
                            raise ValueError("Hasil tindakan tidak valid")
                        db.execute("INSERT INTO actions(task,tool,success,result) VALUES (?,?,?,?)", (task, tool, args["sukses"], text(args.get("hasil"), 2000)))
                        self.activity(db, "tool", tool + (": berhasil" if args["sukses"] else ": gagal/ditolak"))
                    else:
                        actions = [dict(r) for r in db.execute("SELECT tool,success,result FROM actions WHERE task=? ORDER BY id", (task,))]
                        if type(args.get("terhenti", False)) is not bool:
                            raise ValueError("Status tugas tidak valid")
                        status = "ditinjau" if not args.get("terhenti", False) and actions and all(a["success"] for a in actions) else "belum_selesai"
                        result = {"status": status, "tindakan": actions, "catatan": "Keberhasilan tool bukan bukti semua tujuan tercapai; tinjau hasil terhadap rencana."}
                        db.execute("UPDATE tasks SET status=?,evaluation=? WHERE id=?", (status, json.dumps(result, ensure_ascii=False), task))
            elif op == "reset":
                self.replace(db, {"fakta": [], "riwayat": [], "preferensi": {}, "persona": DEFAULT_PERSONA, "pengalaman": [], "aktivitas": []})
            else:
                raise ValueError("Operasi tidak diizinkan")
            return {"state": self.snapshot(db), "result": result}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api/local" or not hmac.compare_digest(self.headers.get("X-Ringly-Token", "").encode("utf-8"), self.server.token.encode("utf-8")):
            return self.reply(403, {"error": "Akses ditolak"})
        if self.headers.get("Content-Type", "").split(";")[0] != "application/json":
            return self.reply(415, {"error": "Gunakan JSON"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                return self.reply(413, {"error": "Data terlalu besar"})
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("Permintaan tidak valid")
            return self.reply(200, self.server.store.dispatch(data.get("op"), data.get("args", {})))
        except (ValueError, TypeError, KeyError):
            return self.reply(400, {"error": "Data tidak valid atau operasi tidak diizinkan"})
        except sqlite3.Error:
            return self.reply(503, {"error": "Database lokal tidak tersedia"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8767)
    parser.add_argument("--db", default=str(Path(__file__).parent / "data" / "ringly.sqlite3"))
    args = parser.parse_args()
    token = os.environ.get("RINGLY_LOCAL_TOKEN", "")
    if not token:
        raise SystemExit("RINGLY_LOCAL_TOKEN wajib disetel oleh launcher")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.token = token
    server.store = Store(args.db)
    server.serve_forever()


if __name__ == "__main__":
    main()
