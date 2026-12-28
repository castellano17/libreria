import os
import re
import shutil
import threading
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from .models import Book
from .scanner import BookMetadata, EPUBScanner

MAX_BOOK_UPLOAD_MB = int(os.getenv("MAX_BOOK_UPLOAD_MB", "100"))
MAX_COVER_UPLOAD_MB = int(os.getenv("MAX_COVER_UPLOAD_MB", "10"))
UNKNOWN_AUTHOR = "Autor desconocido"


class BookUploader:
    def __init__(self, scanner: EPUBScanner, uploads_dir: str):
        self.scanner = scanner
        self.uploads_dir = Path(uploads_dir)
        self._registration_lock = threading.Lock()

    def add_book(
        self,
        db: Session,
        epub_file: UploadFile,
        cover_file: Optional[UploadFile],
        fallback_author: Optional[str],
    ) -> Book:
        original_name = Path(epub_file.filename or "")
        if original_name.suffix.lower() != ".epub":
            raise HTTPException(status_code=422, detail="El archivo debe ser un EPUB")
        _ensure_size(epub_file, MAX_BOOK_UPLOAD_MB)

        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        final_path = self.uploads_dir / _build_stored_name(original_name.stem)
        temporary_path = final_path.with_suffix(".part")
        created_covers = []

        try:
            with temporary_path.open("wb") as destination:
                shutil.copyfileobj(epub_file.file, destination)

            metadata = self._read_metadata(
                temporary_path, original_name.stem, fallback_author or UNKNOWN_AUTHOR
            )
            if metadata.cover_path:
                created_covers.append(metadata.cover_path)
            if cover_file:
                metadata.cover_path = self._store_cover(cover_file)
                created_covers.append(metadata.cover_path)

            temporary_path.rename(final_path)
            metadata.file_path = str(final_path)
            book = Book(**vars(metadata))
            with self._registration_lock:
                _ensure_not_duplicated(db, metadata)
                db.add(book)
                db.commit()
        except Exception:
            db.rollback()
            temporary_path.unlink(missing_ok=True)
            final_path.unlink(missing_ok=True)
            for cover_name in created_covers:
                self._delete_cover(cover_name)
            raise

        for cover_name in created_covers:
            if cover_name != book.cover_path:
                self._delete_cover(cover_name)
        return book

    def replace_cover(self, db: Session, book: Book, cover_file: UploadFile) -> Book:
        previous_cover = book.cover_path
        new_cover = self._store_cover(cover_file)
        try:
            book.cover_path = new_cover
            db.commit()
        except Exception:
            db.rollback()
            self._delete_cover(new_cover)
            raise
        if previous_cover:
            self._delete_cover(previous_cover)
        return book

    def _read_metadata(
        self, epub_path: Path, default_title: str, default_author: str
    ) -> BookMetadata:
        try:
            return self.scanner.read_metadata(epub_path, default_title, default_author)
        except Exception as error:
            raise HTTPException(
                status_code=422, detail="El EPUB está dañado o no es válido"
            ) from error

    def _store_cover(self, cover_file: UploadFile) -> str:
        _ensure_size(cover_file, MAX_COVER_UPLOAD_MB)
        try:
            return self.scanner.save_cover(
                cover_file.file.read(), f"{uuid.uuid4().hex}.jpg"
            )
        except Exception as error:
            raise HTTPException(
                status_code=422, detail="La carátula no es una imagen válida"
            ) from error

    def _delete_cover(self, cover_name: str) -> None:
        (self.scanner.covers_dir / cover_name).unlink(missing_ok=True)


def _build_stored_name(original_stem: str) -> str:
    readable_name = re.sub(r"[^\w-]+", "-", original_stem).strip("-")[:60]
    return f"{readable_name or 'book'}-{uuid.uuid4().hex[:12]}.epub"


def _ensure_size(file: UploadFile, max_megabytes: int) -> None:
    if (file.size or 0) > max_megabytes * 1024 * 1024:
        raise HTTPException(
            status_code=413, detail=f"El archivo supera el máximo de {max_megabytes} MB"
        )


def _ensure_not_duplicated(db: Session, metadata: BookMetadata) -> None:
    duplicate = (
        db.query(Book.id)
        .filter(
            Book.title == metadata.title,
            Book.author == metadata.author,
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Este libro ya está en la biblioteca")
