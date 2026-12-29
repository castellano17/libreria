import json
import os
import urllib.error
import urllib.request

from fastapi import Depends, Header, HTTPException

SUPABASE_URL = os.getenv("VITE_SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("VITE_SUPABASE_ANON_KEY", "")
SUPABASE_TIMEOUT_SECONDS = float(os.getenv("SUPABASE_TIMEOUT_SECONDS", "10"))

ADMIN_EMAILS = {
    email.strip().lower()
    for email in os.getenv("ADMIN_EMAILS", "").split(",")
    if email.strip()
}

ADMIN_ROLE = "admin"

LOGIN_REQUIRED_DETAIL = "Inicia sesión para continuar"
ADMIN_REQUIRED_DETAIL = "No tienes permiso de administrador"
OWNER_REQUIRED_DETAIL = "Solo el dueño puede gestionar usuarios"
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


def is_owner(user: dict) -> bool:
    return (user.get("email") or "").lower() in ADMIN_EMAILS


def is_admin(user: dict) -> bool:
    role = (user.get("app_metadata") or {}).get("role")
    return is_owner(user) or role == ADMIN_ROLE


def require_admin(user: dict = Depends(require_user)) -> dict:
    if not is_admin(user):
        raise HTTPException(status_code=403, detail=ADMIN_REQUIRED_DETAIL)
    return user


def require_owner(user: dict = Depends(require_user)) -> dict:
    if not is_owner(user):
        raise HTTPException(status_code=403, detail=OWNER_REQUIRED_DETAIL)
    return user
