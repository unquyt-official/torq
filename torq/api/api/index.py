"""Vercel entry point: every request is rewritten here (see vercel.json).

The rewrite sends the visitor's original path as ?__path=..., because Vercel
may hand the function its own path (/api/index) instead of the one asked for.
"""
import os
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "torq_api.settings")

from torq_api.wsgi import application  # noqa: E402

PREFIX = "/api/index"


def app(environ, start_response):
    original = None
    rest = []
    for key, value in parse_qsl(environ.get("QUERY_STRING", ""), keep_blank_values=True):
        if key == "__path" and original is None:
            original = value
        else:
            rest.append((key, value))
    if original is not None:
        environ["PATH_INFO"] = "/" + original.lstrip("/")
        environ["QUERY_STRING"] = urlencode(rest)
    elif environ.get("PATH_INFO", "").startswith(PREFIX):
        environ["PATH_INFO"] = environ["PATH_INFO"][len(PREFIX):] or "/"
    environ["SCRIPT_NAME"] = ""
    return application(environ, start_response)
