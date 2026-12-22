from collections import defaultdict
from datetime import datetime, timedelta

def detect_threats(logs):
    failed_attempts = defaultdict(list)
    alerts = []

    for log in logs:
        if log["status"] == "Failed" and log["ip_address"] not in ("-", "Unknown", "", None):
            failed_attempts[log["ip_address"]].append(
                datetime.fromisoformat(log["timestamp"])
            )

    for ip, timestamps in failed_attempts.items():
        timestamps.sort()
        peak = 0
        left = 0

        for right in range(len(timestamps)):
            while timestamps[right] - timestamps[left] > timedelta(minutes=5):
                left += 1

            peak = max(peak, right - left + 1)

        if peak >= 5:
            severity = "High" if peak >= 10 else "Medium"

            alerts.append({
                "ip_address": ip,
                "type": "Repeated failed logins",
                "attempts": peak,
                "severity": severity,
                "recommendation": "Review authentication activity"
            })

    return alerts
