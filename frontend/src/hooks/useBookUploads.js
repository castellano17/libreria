import { useCallback } from "react";
import { useAuth } from "./useAuth";

const API_BASE = "/api";

export function useBookUploads() {
  const { getAccessToken } = useAuth();

  const sendForm = useCallback(async (path, method, fields) => {
    const body = new FormData();
    Object.entries(fields).forEach(([name, value]) => {
      if (value) body.append(name, value);
    });
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await getAccessToken()}` },
      body,
    });
    return readResponse(response);
  }, []);

  const uploadBook = useCallback(
    (file, cover, fallbackAuthor) =>
      sendForm("/admin/books", "POST", {
        file,
        cover,
        fallback_author: fallbackAuthor,
      }),
    [sendForm],
  );

  const replaceCover = useCallback(
    (bookId, cover) =>
      sendForm(`/admin/books/${bookId}/cover`, "PUT", { cover }),
    [sendForm],
  );

  return { uploadBook, replaceCover };
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  const message =
    typeof data.detail === "string"
      ? data.detail
      : `Error del servidor (${response.status})`;
  throw Object.assign(new Error(message), { status: response.status });
}
