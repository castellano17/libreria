import { useState } from "react";

const PARALLEL_UPLOADS = 3;
const MAX_DETAILED_ENTRIES = 50;
const DUPLICATE_STATUS_CODE = 409;

const STATUS_LABELS = {
  pending: "Pendiente",
  uploading: "Subiendo...",
  done: "✓ Subido",
  skipped: "Omitido: ya existe",
  error: "Error",
};

const PICKER_CLASS =
  "block p-6 text-center rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400 hover:border-blue-500 focus-within:border-blue-500 cursor-pointer transition-colors";

const isFinished = (entry) =>
  entry.status === "done" || entry.status === "skipped";

const isVisibleEpub = (file) =>
  file.name.toLowerCase().endsWith(".epub") && !file.name.startsWith(".");

const getAuthorFolder = (file) => {
  const folders = file.webkitRelativePath.split("/").slice(1, -1);
  return folders[folders.length - 1] ?? null;
};

const createEntry = (file) => ({
  id: crypto.getRandomValues(new Uint32Array(2)).join("-"),
  file,
  authorFolder: getAuthorFolder(file),
  cover: null,
  status: "pending",
  error: null,
});

export default function BookUploader({ onUpload, onUploaded }) {
  const [entries, setEntries] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);

  const updateEntry = (id, changes) =>
    setEntries((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, ...changes } : entry,
      ),
    );

  const handleFilesSelected = (event) => {
    const newEntries = Array.from(event.target.files)
      .filter(isVisibleEpub)
      .map(createEntry);
    event.target.value = "";
    setNotice(newEntries.length === 0 ? "No se encontraron archivos EPUB" : null);
    setEntries((current) => [
      ...current.filter((entry) => !isFinished(entry)),
      ...newEntries,
    ]);
  };

  const uploadEntry = async (entry) => {
    updateEntry(entry.id, { status: "uploading", error: null });
    try {
      await onUpload(entry.file, entry.cover, entry.authorFolder);
      updateEntry(entry.id, { status: "done" });
    } catch (uploadError) {
      const isDuplicate = uploadError.status === DUPLICATE_STATUS_CODE;
      updateEntry(
        entry.id,
        isDuplicate
          ? { status: "skipped" }
          : { status: "error", error: uploadError.message },
      );
    }
  };

  const handleUpload = async () => {
    setUploading(true);
    const queue = entries.filter((entry) => !isFinished(entry));
    const uploadFromQueue = async () => {
      while (queue.length > 0) await uploadEntry(queue.shift());
    };
    await Promise.all(
      Array.from({ length: PARALLEL_UPLOADS }, uploadFromQueue),
    );
    setUploading(false);
    onUploaded();
  };

  const pendingCount = entries.filter((entry) => !isFinished(entry)).length;
  const visibleEntries =
    entries.length <= MAX_DETAILED_ENTRIES
      ? entries
      : entries.filter((entry) => entry.status === "error");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className={PICKER_CLASS}>
          Elegir carpeta
          <input
            type="file"
            webkitdirectory=""
            disabled={uploading}
            onChange={handleFilesSelected}
            className="sr-only"
          />
        </label>
        <label className={PICKER_CLASS}>
          Elegir archivos
          <input
            type="file"
            accept=".epub,application/epub+zip"
            multiple
            disabled={uploading}
            onChange={handleFilesSelected}
            className="sr-only"
          />
        </label>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        La carátula se saca de cada EPUB. Los libros que ya existen se omiten.
      </p>
      {notice && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {notice}
        </p>
      )}

      {entries.length > 0 && <UploadSummary entries={entries} />}
      {visibleEntries.length > 0 && (
        <ul className="space-y-2 max-h-72 overflow-y-auto">
          {visibleEntries.map((entry) => (
            <UploadEntry
              key={entry.id}
              entry={entry}
              disabled={uploading || isFinished(entry)}
              onCoverSelected={(cover) => updateEntry(entry.id, { cover })}
            />
          ))}
        </ul>
      )}

      <button
        onClick={handleUpload}
        disabled={uploading || pendingCount === 0}
        className="w-full py-3 rounded-xl font-medium transition-colors bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white"
      >
        {uploading ? "Subiendo..." : "Subir"}
      </button>
    </div>
  );
}

function UploadSummary({ entries }) {
  const countByStatus = (status) =>
    entries.filter((entry) => entry.status === status).length;
  const uploadedCount = countByStatus("done");
  const skippedCount = countByStatus("skipped");
  const errorCount = countByStatus("error");
  const processedCount = uploadedCount + skippedCount + errorCount;

  return (
    <div className="space-y-2">
      <progress
        value={processedCount}
        max={entries.length}
        aria-label="Progreso de la subida"
        className="w-full h-2 accent-blue-500"
      />
      <p className="text-sm text-gray-700 dark:text-gray-300">
        {processedCount} de {entries.length} · {uploadedCount} subidos ·{" "}
        {skippedCount} omitidos · {errorCount} con error
      </p>
    </div>
  );
}

function UploadEntry({ entry, disabled, onCoverSelected }) {
  return (
    <li className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-gray-900 dark:text-white truncate">
          {entry.file.name}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
          {STATUS_LABELS[entry.status]}
        </span>
      </div>
      {entry.error && (
        <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {entry.error}
        </p>
      )}
      {!disabled && (
        <label className="mt-1 block text-xs text-blue-600 dark:text-blue-400 cursor-pointer truncate focus-within:underline">
          {entry.cover ? `Carátula: ${entry.cover.name}` : "Usar otra carátula"}
          <input
            type="file"
            accept="image/*"
            onChange={(event) => onCoverSelected(event.target.files[0] ?? null)}
            className="sr-only"
          />
        </label>
      )}
    </li>
  );
}
