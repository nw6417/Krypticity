from notifications import notify_threats
from testlab import record_attempt, get_lab_events, reset_lab
from flask import request, session, redirect, abort
import secrets
from flask import Flask, render_template, jsonify
import sqlite3 
from pathlib import Path
#import the simulator and detector modules
from simulator import generate_logs
from detector import detect_threats
from monitor import read_windows_logs
import pywintypes

app = Flask(__name__)
app.secret_key = secrets.token_hex(32)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Strict"

# protect the local backend
@app.before_request
def protect_backend():
    token = app.config.get("LOCAL_TOKEN")

    if not token:
        abort(403)

    supplied = request.args.get("token", "")

    if request.path == "/" and secrets.compare_digest(supplied, token):
        session["authorized"] = True
        return redirect("/")

    if not session.get("authorized"):
        abort(403)

    if request.method == "POST":
        if request.headers.get("Origin") != request.host_url.rstrip("/"):
            abort(403)

import os

DATA_FOLDER = Path(os.environ["LOCALAPPDATA"]) / "Krypticity"
DATA_FOLDER.mkdir(parents=True, exist_ok=True)

DATABASE = DATA_FOLDER / "krypticity.db"
#i guess this is where the database will be storede

def init_db():
    with sqlite3.connect(DATABASE) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                username TEXT NOT NULL,
                ip_address TEXT NOT NULL,
                status TEXT NOT NULL
            )
        """)


def get_logs():
    with sqlite3.connect(DATABASE) as conn:
        conn.row_factory = sqlite3.Row

        rows = conn.execute(
            "SELECT * FROM logs ORDER BY id DESC"
        ).fetchall()

        return [dict(row) for row in rows]


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/logs")
def logs():
    return jsonify(get_logs())


@app.route("/api/generate", methods=["POST"])
def generate():
    events = generate_logs(50)

    with sqlite3.connect(DATABASE) as conn:
        conn.executemany("""
            INSERT INTO logs
            (timestamp, username, ip_address, status)
            VALUES (?, ?, ?, ?)
        """, [
            (
                event["timestamp"],
                event["username"],
                event["ip_address"],
                event["status"]
            )
            for event in events
        ])

    return jsonify({"message": "50 simulated logs generated"})


@app.route("/api/alerts")
def alerts():
    return jsonify(detect_threats(get_logs()))


@app.route("/api/stats")
def stats():
    logs = get_logs()

    return jsonify({
        "total": len(logs),
        "successful": sum(
            log["status"] == "Success" for log in logs
        ),
        "failed": sum(
            log["status"] == "Failed" for log in logs
        ),
        "alerts": len(detect_threats(logs))
    })


@app.route("/api/reset", methods=["POST"])
def reset():
    with sqlite3.connect(DATABASE) as conn:
        conn.execute("DELETE FROM logs")

    return jsonify({"message": "Simulation reset"})

# retrieve reeeal Windows authentication events
@app.route("/api/windows-logs")
def windows_logs():
    try:
        logs = read_windows_logs(100)
        alerts = detect_threats(logs)
        notify_threats(alerts)

        return jsonify({
            "logs": logs,
            "alerts": alerts,
            "mode": "real"
        })

    except pywintypes.error as error:
        if error.winerror == 5:
            return jsonify({
                "error": "Windows security log access has not been authorized."
            }), 403

        return jsonify({
            "error": "Unable to read Windows security logs."
        }), 500

# test lab authentication events
@app.route("/api/lab/attempt", methods=["POST"])
def lab_attempt():
    data = request.get_json(silent=True) or {}
    outcome = data.get("outcome")

    if outcome not in ("Success", "Failed"):
        return jsonify({"error": "Invalid test outcome"}), 400

    event = record_attempt(
        "LabUser",
        outcome == "Success"
    )

    return jsonify(event)


@app.route("/api/lab/logs")
def lab_logs():
    logs = get_lab_events()
    alerts = detect_threats(logs)

    return jsonify({
        "logs": logs,
        "alerts": alerts,
        "mode": "lab"
    })


@app.route("/api/lab/reset", methods=["POST"])
def lab_reset():
    reset_lab()
    return jsonify({"message": "Test Lab reset"})
init_db()

if __name__ == "__main__":
    app.run(debug=False)
