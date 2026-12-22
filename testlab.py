import sqlite3
import os
from pathlib import Path
from datetime import datetime

DATA_FOLDER = Path(os.environ["LOCALAPPDATA"]) / "Krypticity"
DATA_FOLDER.mkdir(parents=True, exist_ok=True)

DATABASE = DATA_FOLDER / "testlab.db"

with sqlite3.connect(DATABASE) as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS lab_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            username TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            status TEXT NOT NULL
        )
    """)

# create isolated test authentication events
def record_attempt(username, successful):
    event = {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "username": username,
        "ip_address": "192.0.2.100",
        "status": "Success" if successful else "Failed"
    }

    with sqlite3.connect(DATABASE) as conn:
        cursor = conn.execute("""
            INSERT INTO lab_events
            (timestamp, username, ip_address, status)
            VALUES (?, ?, ?, ?)
        """, tuple(event.values()))

        event["id"] = cursor.lastrowid

    return event


def get_lab_events():
    with sqlite3.connect(DATABASE) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM lab_events ORDER BY id DESC"
        ).fetchall()

        return [dict(row) for row in rows]


def reset_lab():
    with sqlite3.connect(DATABASE) as conn:
        conn.execute("DELETE FROM lab_events")