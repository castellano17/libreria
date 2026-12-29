import json
import os
import urllib.error
import urllib.request
from typing import Optional

from fastapi import HTTPException

from .auth_service import SUPABASE_TIMEOUT_SECONDS, SUPABASE_URL

SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
USERS_PER_REQUEST = 1000

ERRORS_BY_CODE = {
    "email_exists": (409, "Ya existe un usuario con ese correo"),
    "user_already_exists": (409, "Ya existe un usuario con ese correo"),
    "user_not_found": (404, "Usuario no encontrado"),
    "weak_password": (422, "La contraseña es demasiado débil"),
    "email_address_invalid": (422, "El correo no es válido"),
    "validation_failed": (422, "Revisa los datos ingresados"),
}


def list_users() -> list[dict]:
    users = []
    page = 1
    while True:
        batch = _request(
            "GET", f"/admin/users?page={page}&per_page={USERS_PER_REQUEST}"
        )["users"]
        users.extend(batch)
        if len(batch) < USERS_PER_REQUEST:
            return users
        page += 1


def get_user(user_id: str) -> dict:
    return _request("GET", f"/admin/users/{user_id}")


def create_user(attributes: dict) -> dict:
    return _request("POST", "/admin/users", attributes)


def update_user(user_id: str, attributes: dict) -> dict:
    return _request("PUT", f"/admin/users/{user_id}", attributes)


def delete_user(user_id: str) -> None:
    _request("DELETE", f"/admin/users/{user_id}")


def is_email_confirmation_required() -> bool:
    return not _request("GET", "/settings")["mailer_autoconfirm"]


def _request(method: str, path: str, payload: Optional[dict] = None) -> dict:
    if not SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=503,
            detail="Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor",
        )
    request = urllib.request.Request(
        f"{SUPABASE_URL}/auth/v1{path}",
        data=json.dumps(payload).encode() if payload is not None else None,
        method=method,
        headers={
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            return json.loads(response.read() or b"{}")
    except urllib.error.HTTPError as error:
        raise _translate_error(error) from error
    except (OSError, ValueError) as error:
        raise HTTPException(
            status_code=503, detail="No se pudo conectar con Supabase"
        ) from error


def _translate_error(error: urllib.error.HTTPError) -> HTTPException:
    try:
        error_code = json.loads(error.read()).get("error_code")
    except (ValueError, AttributeError):
        error_code = None
    if error_code in ERRORS_BY_CODE:
        status_code, detail = ERRORS_BY_CODE[error_code]
        return HTTPException(status_code=status_code, detail=detail)
    if error.code in (401, 403):
        return HTTPException(
            status_code=503, detail="La clave de administración de Supabase no es válida"
        )
    return HTTPException(status_code=502, detail="Supabase rechazó la operación")
