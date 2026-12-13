#!/usr/bin/env python3
"""Serve this folder and open it in the browser. Python 3 only, no dependencies.

    python3 serve.py [port]

Browsers do not load ES modules from file://, so the games need a web server. This is the
simplest one: it serves the folder on http://localhost:8000/ (or the next free port).
"""
import functools
import http.server
import os
import socketserver
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # always show the latest edit
        super().end_headers()


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    first = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = functools.partial(Handler, directory=ROOT)
    for port in range(first, first + 20):
        try:
            server = Server(("127.0.0.1", port), handler)
            break
        except OSError:  # port already in use: try the next one
            continue
    else:
        sys.exit(f"No free port in {first}-{first + 19}.")
    url = f"http://localhost:{port}/"
    print(f"Serving {ROOT}\nOpen {url}  (Ctrl+C to stop)")
    threading.Timer(0.5, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
