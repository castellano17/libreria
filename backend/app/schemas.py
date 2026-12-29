from pydantic import BaseModel, ConfigDict, Field, field_validator
from datetime import datetime
from typing import Optional


class BookBase(BaseModel):
    title: str
    author: str
    file_path: str
    cover_path: Optional[str] = None
    description: Optional[str] = None
    language: Optional[str] = None
    publisher: Optional[str] = None
    genre: Optional[str] = None
    file_size: Optional[int] = None


class BookResponse(BookBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class BookUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=500)
    author: str = Field(min_length=1, max_length=300)
    description: Optional[str] = None
    language: Optional[str] = Field(None, max_length=50)
    publisher: Optional[str] = Field(None, max_length=300)
    genre: Optional[str] = Field(None, max_length=200)

    @field_validator("description", "language", "publisher", "genre")
    @classmethod
    def empty_to_none(cls, value: Optional[str]) -> Optional[str]:
        return value or None


class UserCreate(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=6, max_length=72)


class UserUpdate(BaseModel):
    email: Optional[str] = Field(None, min_length=3, max_length=255)
    password: Optional[str] = Field(None, min_length=6, max_length=72)
    is_admin: Optional[bool] = None


class UserResponse(BaseModel):
    id: str
    email: str
    is_email_verified: bool
    is_admin: bool
    is_owner: bool
    created_at: datetime
    last_sign_in_at: Optional[datetime] = None


class UserList(BaseModel):
    items: list[UserResponse]
    is_email_confirmation_required: bool


class PaginatedBooks(BaseModel):
    items: list[BookResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ScanStatus(BaseModel):
    status: str
    total_files: int
    processed: int
    errors: int
