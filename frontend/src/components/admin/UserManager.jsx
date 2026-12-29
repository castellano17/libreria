import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../hooks/useApi";
import DeleteUserDialog from "./DeleteUserDialog";
import { ErrorMessage } from "./FormControls";
import UserForm from "./UserForm";

const DIALOGS = { CREATE: "create", EDIT: "edit", DELETE: "delete" };

const ACTION_CLASS =
  "px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50";
const NEUTRAL_ACTION_CLASS = `${ACTION_CLASS} bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700`;
const DANGER_ACTION_CLASS = `${ACTION_CLASS} bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50`;

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("es-ES") : "nunca";

const getRoleLabel = (user) => {
  if (user.is_owner) return "Dueño";
  return user.is_admin ? "Administrador" : "Lector";
};

export default function UserManager() {
  const callApi = useApi();
  const [userList, setUserList] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);

  const loadUsers = useCallback(async () => {
    setError(null);
    try {
      setUserList(await callApi("/admin/users"));
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [callApi]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const closeDialog = () => setDialog(null);

  const handleSaved = () => {
    closeDialog();
    loadUsers();
  };

  if (!userList) {
    return error ? (
      <ErrorMessage>{error}</ErrorMessage>
    ) : (
      <p className="text-sm text-gray-500">Cargando...</p>
    );
  }

  const visibleUsers = userList.items.filter((user) =>
    user.email.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <section className="space-y-4">
      {!userList.is_email_confirmation_required && (
        <p className="p-4 text-sm bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-200">
          Supabase está confirmando los correos automáticamente, así que
          «Verificado» no demuestra que el correo sea de esa persona. Activa
          «Confirm email» en Supabase.
        </p>
      )}
      <ErrorMessage>{error}</ErrorMessage>

      <div className="flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por correo..."
          aria-label="Buscar usuarios"
          className="search-input max-w-xl"
        />
        <button
          onClick={() => setDialog({ type: DIALOGS.CREATE })}
          className={`${ACTION_CLASS} flex-shrink-0 bg-blue-500 hover:bg-blue-600 text-white`}
        >
          Nuevo usuario
        </button>
      </div>

      <ul className="space-y-2">
        {visibleUsers.map((user) => (
          <li
            key={user.id}
            className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl bg-white dark:bg-gray-900 shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {user.email}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {getRoleLabel(user)} ·{" "}
                {user.is_email_verified ? "Verificado" : "Sin verificar"} · Alta:{" "}
                {formatDate(user.created_at)} · Último acceso:{" "}
                {formatDate(user.last_sign_in_at)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setDialog({ type: DIALOGS.EDIT, user })}
                aria-label={`Editar ${user.email}`}
                className={NEUTRAL_ACTION_CLASS}
              >
                Editar
              </button>
              {!user.is_owner && (
                <button
                  onClick={() => setDialog({ type: DIALOGS.DELETE, user })}
                  aria-label={`Eliminar ${user.email}`}
                  className={DANGER_ACTION_CLASS}
                >
                  Eliminar
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {dialog?.type === DIALOGS.DELETE && (
        <DeleteUserDialog
          user={dialog.user}
          onClose={closeDialog}
          onDeleted={handleSaved}
        />
      )}
      {(dialog?.type === DIALOGS.CREATE || dialog?.type === DIALOGS.EDIT) && (
        <UserForm
          user={dialog.user}
          onClose={closeDialog}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
