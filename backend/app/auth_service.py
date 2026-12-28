import json
import os
import urllib.error
import urllib.request

from fastapi import Header, HTTPException

SUPABASE_URL = os.getenv("VITE_SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("VITE_SUPABASE_ANON_KEY", "")
SUPABASE_TIMEOUT_SECONDS = float(os.getenv("SUPABASE_TIMEOUT_SECONDS", "10"))

LOGIN_REQUIRED_DETAIL = "Inicia sesión para enviar libros a tu Kindle"
AUTH_UNAVAILABLE_DETAIL = "No se pudo verificar tu sesión. Inténtalo más tarde"


def require_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail=LOGIN_REQUIRED_DETAIL)

    try:
        request = urllib.request.Request(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"Authorization": authorization, "apikey": SUPABASE_ANON_KEY},
        )
        with urllib.request.urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        if error.code in (401, 403):
            raise HTTPException(status_code=401, detail=LOGIN_REQUIRED_DETAIL)
        raise HTTPException(status_code=503, detail=AUTH_UNAVAILABLE_DETAIL)
    except (OSError, ValueError):
        raise HTTPException(status_code=503, detail=AUTH_UNAVAILABLE_DETAIL)
