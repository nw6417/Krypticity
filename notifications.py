from windows_toasts import WindowsToaster, Toast

toaster = WindowsToaster("Krypticity")

# send desktop security notifications
def send_notification(title, message):
    toast = Toast()
    toast.text_fields = [title, message]
    toaster.show_toast(toast)


if __name__ == "__main__":
    send_notification(
        "Krypticity Security Alert",
        "Desktop notifications are working."
    )
notified_alerts = set()

# prevent duplicate security notifications
def notify_threats(alerts):
    current_alerts = set()

    for alert in alerts:
        key = (alert["ip_address"], alert["severity"])
        current_alerts.add(key)

        if key not in notified_alerts:
            try:
                send_notification(
                    "Krypticity - " + alert["severity"] + " Alert",
                    "Suspicious authentication activity detected."
                )
                notified_alerts.add(key)
            except Exception as error:
                print("Notification failed:", error)

    notified_alerts.intersection_update(current_alerts)