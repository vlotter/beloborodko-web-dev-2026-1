"""Открывает оглавление в браузере после запуска локального сервера."""
from pathlib import Path
import webbrowser

from server import ROOT, create_server


def main():
    data = Path.home() / ".foodconstruct-labs"
    for port in (8000, 8026, 0):
        try:
            server = create_server(ROOT, data, port)
            break
        except OSError:
            if not port:
                raise
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print("ЛанчБокс", url)
        print("Чтобы остановить сервер, нажмите Ctrl+C.")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
