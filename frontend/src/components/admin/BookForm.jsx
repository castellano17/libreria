import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { useBookUploads } from "../../hooks/useBookUploads";
import { useFormSubmit } from "../../hooks/useFormSubmit";
import Dialog from "./Dialog";
import { ErrorMessage, SubmitButton, TextField } from "./FormControls";

const FIELDS = [
  { name: "title", label: "Título", required: true, maxLength: 500 },
  { name: "author", label: "Autor", required: true, maxLength: 300 },
  { name: "genre", label: "Género", maxLength: 200 },
  { name: "language", label: "Idioma", maxLength: 50 },
  { name: "publisher", label: "Editorial", maxLength: 300 },
  { name: "description", label: "Descripción", multiline: true },
];

export default function BookForm({ book, onClose, onSaved }) {
  const callApi = useApi();
  const { replaceCover } = useBookUploads();
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(({ name }) => [name, book[name] ?? ""])),
  );
  const [cover, setCover] = useState(null);

  const { isSaving, error, handleSubmit } = useFormSubmit(async () => {
    if (cover) await replaceCover(book.id, cover);
    await callApi(`/admin/books/${book.id}`, { method: "PATCH", json: values });
    onSaved();
  });

  return (
    <Dialog title="Editar libro" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {FIELDS.map(({ name, ...fieldProps }) => (
          <TextField
            key={name}
            id={`book-${name}`}
            value={values[name]}
            onChange={(value) =>
              setValues((current) => ({ ...current, [name]: value }))
            }
            disabled={isSaving}
            {...fieldProps}
          />
        ))}
        <label className="block text-sm text-blue-600 dark:text-blue-400 cursor-pointer truncate focus-within:underline">
          {cover ? `Carátula: ${cover.name}` : "Cambiar carátula"}
          <input
            type="file"
            accept="image/*"
            disabled={isSaving}
            onChange={(event) => setCover(event.target.files[0] ?? null)}
            className="sr-only"
          />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <SubmitButton isSaving={isSaving} />
      </form>
    </Dialog>
  );
}
