const INPUT_CLASS =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50";

export function TextField({ id, label, onChange, multiline, ...inputProps }) {
  const Control = multiline ? "textarea" : "input";
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
      >
        {label}
      </label>
      <Control
        id={id}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
        {...(multiline && { rows: 6 })}
        {...inputProps}
      />
    </div>
  );
}

export function ErrorMessage({ children }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="p-3 rounded-lg text-sm bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
    >
      {children}
    </p>
  );
}

export function SubmitButton({ isSaving }) {
  return (
    <button
      type="submit"
      disabled={isSaving}
      className="w-full py-2 px-4 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
    >
      {isSaving ? "Guardando..." : "Guardar"}
    </button>
  );
}
