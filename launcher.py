import threading
import secrets
import webview
webview.settings["ALLOW_DOWNLOADS"] = True
from werkzeug.serving import make_server
from app import app

def main():
    token = secrets.token_urlsafe(32)
    app.config["LOCAL_TOKEN"] = token

    # start the local backend
    server = make_server("127.0.0.1", 0, app)
    port = server.server_port

    server_thread = threading.Thread(
        target=server.serve_forever,
        daemon=True
    )

    server_thread.start()

    # create the desktop application window
    webview.create_window(
        "Krypticity",
        f"http://127.0.0.1:{port}/?token={token}",
        width=1400,
        height=900,
        min_size=(1000, 650)
    )

    try:
        webview.start()
    finally:
        server.shutdown()

if __name__ == "__main__":
    main()