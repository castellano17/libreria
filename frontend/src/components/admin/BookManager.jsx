import { useState } from "react";
import { useBooks } from "../../hooks/useBooks";
import Pagination from "../Pagination";
import SearchBar from "../SearchBar";
import BookForm from "./BookForm";

export default function BookManager() {
  const {
    books,
    loading,
    error,
    page,
    pageSize,
    totalPages,
    total,
    handlePageChange,
    handlePageSizeChange,
    handleSearch,
    refreshLibrary,
  } = useBooks();
  const [editedBook, setEditedBook] = useState(null);

  const handleSaved = () => {
    setEditedBook(null);
    refreshLibrary();
  };

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="max-w-xl flex-1">
          <SearchBar onSearch={handleSearch} />
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {loading ? "Cargando..." : `${total.toLocaleString()} libros`}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <ul className="space-y-2">
        {books.map((book) => (
          <li
            key={book.id}
            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-gray-900 shadow-sm"
          >
            <div className="w-10 h-14 flex-shrink-0 rounded bg-gray-100 dark:bg-gray-800 overflow-hidden">
              {book.cover_path && (
                <img
                  src={`/covers/${book.cover_path}`}
                  alt=""
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {book.title}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {[book.author, book.genre, book.language]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <button
              onClick={() => setEditedBook(book)}
              aria-label={`Editar ${book.title}`}
              className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Editar
            </button>
          </li>
        ))}
      </ul>

      <Pagination
        page={page}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      {editedBook && (
        <BookForm
          book={editedBook}
          onClose={() => setEditedBook(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
