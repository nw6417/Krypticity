<p align="center">
  <img src="static/krypticity.png" width="88" alt="">
</p>

# Krypticity

Krypticity is a Windows desktop app that helps you investigate repeated sign-in failures. Explore a 30-minute activity chart, search individual events, and see which source IPs triggered an alert.

**Try it in under a minute.** Open Test Lab and record five failed logins. Watch the alert change as you add five more. The same detection rule runs on real Windows events.

[Run from source](#run-from-source) · [Try the demo](#try-the-demo) · [How detection works](#how-detection-works) · [Releases](https://github.com/nw6417/Krypticity/releases)

## Application Preview

![Krypticity Security Dashboard](dashboard.png)

## Choose a mode

| Mode | What you can do | Where the events come from |
| --- | --- | --- |
| **Test Lab** | Choose each login outcome and watch the alert change. | Fictional attempts for `LabUser` from one test IP |
| **Simulation** | Generate 50 events at once or start a new batch every five seconds. | Randomly generated accounts, addresses, and outcomes |
| **Real Monitoring** | Review recent successful and failed Windows sign-ins. | Windows Security events 4624 and 4625 |

## Run from source

Tested on Windows 11 Home with 64-bit Python 3.14. With Git and Python installed, open PowerShell and run the following commands.

```powershell
git clone https://github.com/nw6417/Krypticity.git
cd Krypticity
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe launcher.py
```

Use [`launcher.py`](launcher.py) to start the desktop window. It starts Flask on a local port and creates the session that the dashboard needs. Running `app.py` directly skips that setup.

## Try the demo

You can reproduce an alert without entering a password or accessing the Windows Security log.

1. Select **Test Lab** in the sidebar. Start with an empty lab. **Reset Lab** clears saved lab history, so export any records you want to keep first.
2. Click **Failed Login** five times. A **Medium** alert appears for `192.0.2.100`.
3. Click **Failed Login** five more times within five minutes of the first attempt. The same alert changes to **High**. The alert count stays at one because all ten failures share one IP.
4. Click **Export** to save `krypticity-test-lab-events.csv`. Switch to **Simulation Mode** to see its separate event history.

## How detection works

[`detector.py`](detector.py) groups failed events by source IP and sorts each group by time. A sliding window finds the largest number of failures in any five-minute interval for that IP.

| Peak failures per IP in five minutes | Result |
| --- | --- |
| 0–4 | No alert |
| 5–9 | Medium |
| 10 or more | High |

The detector skips failures with a missing or unknown IP. It checks the full set of loaded records, while the activity chart shows the last 30 minutes. An alert can therefore describe an earlier burst. Review the timestamps and accounts before drawing conclusions.

## Windows access and privacy

- **Access:** Real Monitoring requires permission to read the Windows Security log. The installer does not grant that permission. Simulation and Test Lab work independently.
- **Coverage:** While Real Monitoring is selected, the app requests up to 100 matching events every five seconds. A single sign-in can produce several events. Krypticity does not track website logins, block sign-ins, or monitor after the app closes.
- **Storage:** Simulation and Test Lab use separate SQLite files in `%LOCALAPPDATA%\Krypticity`. Windows records are read on demand. Real Monitoring exports can contain usernames and IP addresses. Keep those CSVs private and use Test Lab for public demos.
- **Notifications:** Windows desktop alerts are experimental. Check the dashboard directly when reviewing activity.

## How it fits together

PyWebView opens the desktop window. JavaScript requests events from the local Flask API, then Chart.js plots successful and failed sign-ins by minute. [The Windows reader](monitor.py) uses pywin32 to retrieve events, while [the detector](detector.py) applies the same rule to all three sources.

## Build the Windows installer

From the project root, close Krypticity and rebuild the desktop bundle.

```powershell
.\.venv\Scripts\python.exe -m PyInstaller --noconfirm Krypticity.spec
```

Open [`installer/KrypticitySetup.iss`](installer/KrypticitySetup.iss) in Inno Setup and compile it. The installer is written to `release\KrypticitySetup.exe`. Keep the entire `dist\Krypticity` folder together when testing the unpacked build.

