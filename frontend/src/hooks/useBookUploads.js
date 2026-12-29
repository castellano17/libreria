import { useCallback } from "react";
import { useApi } from "./useApi";

export function useBookUploads() {
  const callApi = useApi();

  const uploadBook = useCallback(
    (file, cover, fallbackAuthor) =>
      callApi("/admin/books", {
        method: "POST",
        form: { file, cover, fallback_author: fallbackAuthor },
      }),
    [callApi],
  );

  const replaceCover = useCallback(
    (bookId, cover) =>
      callApi(`/admin/books/${bookId}/cover`, {
        method: "PUT",
        form: { cover },
      }),
    [callApi],
  );

  return { uploadBook, replaceCover };
}
