import os
from urllib.parse import parse_qsl, urlencode

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "torq_api.settings")
_django = get_wsgi_application()

PREFIX = "/api/index"


def application(environ, start_response):
    """Restore the visitor's path on Vercel.

    vercel.json rewrites every request to /api/index and passes the original
    path as ?__path=...; Vercel may hand Django either form, so accept both.
    """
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
    return _django(environ, start_response)


app = application  # Vercel looks for `app`
