import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from monitor import read_windows_logs

# read authentication events without modifying Windows logs
def collect_events():
    return {
        "logs": read_windows_logs(100),
        "source": "Windows Security",
        "mode": "real"
    }


if __name__ == "__main__":
    try:
        print(json.dumps(collect_events()))
    except Exception:
        print(json.dumps({
            "error": "Unable to read Windows security events."
        }))
        sys.exit(1)