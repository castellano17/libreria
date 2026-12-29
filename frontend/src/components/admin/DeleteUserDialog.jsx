import { useApi } from "../../hooks/useApi";
import { useFormSubmit } from "../../hooks/useFormSubmit";
import Dialog from "./Dialog";
import { ErrorMessage } from "./FormControls";

export default function DeleteUserDialog({ user, onClose, onDeleted }) {
  const callApi = useApi();
  const { isSaving, error, handleSubmit } = useFormSubmit(async () => {
    await callApi(`/admin/users/${user.id}`, { method: "DELETE" });
    onDeleted();
  });

  return (
    <Dialog title="Eliminar usuario" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Se eliminará la cuenta <strong>{user.email}</strong> con sus favoritos
          y su progreso de lectura. No se puede deshacer.
        </p>
        <ErrorMessage>{error}</ErrorMessage>
        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2 px-4 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
        >
          {isSaving ? "Eliminando..." : "Eliminar usuario"}
        </button>
      </form>
    </Dialog>
  );
}
