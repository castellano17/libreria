from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from . import supabase_admin
from .auth_service import ADMIN_ROLE, is_admin, is_owner, require_owner
from .schemas import UserCreate, UserList, UserResponse, UserUpdate

router = APIRouter(prefix="/api/admin/users", dependencies=[Depends(require_owner)])


@router.get("", response_model=UserList)
def get_users():
    return UserList(
        items=[_to_response(user) for user in supabase_admin.list_users()],
        is_email_confirmation_required=supabase_admin.is_email_confirmation_required(),
    )


@router.post("", response_model=UserResponse, status_code=201)
def create_user(data: UserCreate):
    user = supabase_admin.create_user(
        {"email": data.email, "password": data.password, "email_confirm": True}
    )
    return _to_response(user)


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(user_id: UUID, data: UserUpdate):
    user = supabase_admin.get_user(str(user_id))
    changes = data.model_dump(exclude_none=True)
    _ensure_allowed(user, changes)

    attributes = {key: changes[key] for key in ("email", "password") if key in changes}
    if "is_admin" in changes:
        attributes["app_metadata"] = {"role": ADMIN_ROLE if changes["is_admin"] else None}
    return _to_response(supabase_admin.update_user(str(user_id), attributes))


@router.delete("/{user_id}", status_code=204)
def delete_user(user_id: UUID):
    if is_owner(supabase_admin.get_user(str(user_id))):
        raise HTTPException(status_code=403, detail="No se puede eliminar al dueño")
    supabase_admin.delete_user(str(user_id))


def _ensure_allowed(user: dict, changes: dict) -> None:
    if is_owner(user):
        changes_email = changes.get("email", user["email"]).lower() != user["email"].lower()
        if changes_email or changes.get("is_admin") is False:
            raise HTTPException(
                status_code=403,
                detail="No se puede cambiar el correo ni el permiso del dueño",
            )
    if changes.get("is_admin") and not user.get("email_confirmed_at"):
        raise HTTPException(
            status_code=409,
            detail="Solo puede ser administrador un usuario con el correo verificado",
        )


def _to_response(user: dict) -> UserResponse:
    return UserResponse(
        id=user["id"],
        email=user.get("email") or "",
        is_email_verified=bool(user.get("email_confirmed_at")),
        is_admin=is_admin(user),
        is_owner=is_owner(user),
        created_at=user["created_at"],
        last_sign_in_at=user.get("last_sign_in_at"),
    )
