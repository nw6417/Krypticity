import win32evtlog
import xml.etree.ElementTree as ET

# read real Windows authentication events
def read_windows_logs(limit=100):
    logs = []
    namespace = {"e": "http://schemas.microsoft.com/win/2004/08/events/event"}

    query = win32evtlog.EvtQuery(
        "Security",
        win32evtlog.EvtQueryChannelPath |
        win32evtlog.EvtQueryReverseDirection,
        "*[System[(EventID=4624 or EventID=4625)]]"
    )

    try:
        events = []

        while len(events) < limit:
            batch = win32evtlog.EvtNext(
                query,
                min(20, limit - len(events))
            )

            if not batch:
                break

            events.extend(batch)

        for event in events:
            xml = win32evtlog.EvtRender(
                event,
                win32evtlog.EvtRenderEventXml
            )

            root = ET.fromstring(xml)

            event_id = root.find("e:System/e:EventID", namespace).text

            timestamp = root.find(
                "e:System/e:TimeCreated", namespace
            ).attrib["SystemTime"]

            data = {
                item.attrib.get("Name"): item.text
                for item in root.findall(
                    "e:EventData/e:Data", namespace
                )
            }

            logs.append({
                "timestamp": timestamp,
                "username": data.get("TargetUserName") or "Unknown",
                "ip_address": data.get("IpAddress") or "Unknown",
                "status": "Success" if event_id == "4624" else "Failed"
            })

    finally:
        query.Close()

    return logs


if __name__ == "__main__":
    for log in read_windows_logs(10):
        print(log)