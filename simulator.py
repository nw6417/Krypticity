import random
from datetime import datetime

USERS = ["admin", "student", "developer", "guest", "analyst"]

IP_ADDRESSES = [
    "192.0.2.10",
    "192.0.2.25",
    "198.51.100.12",
    "198.51.100.45",
    "203.0.113.50"
]

def generate_event():
    return {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "username": random.choice(USERS),
        "ip_address": random.choice(IP_ADDRESSES),
        "status": random.choices(
            ["Success", "Failed"],
            weights=[65, 35]
        )[0]
    }

def generate_logs(amount=50):
    return [generate_event() for _ in range(amount)]
