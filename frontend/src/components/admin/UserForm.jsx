import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { useFormSubmit } from "../../hooks/useFormSubmit";
import Dialog from "./Dialog";
import { ErrorMessage, SubmitButton, TextField } from "./FormControls";

export default function UserForm({ user, onClose, onSaved }) {
  const callApi = useApi();
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(user?.is_admin ?? false);

  const createUser = () =>
    callApi("/admin/users", { method: "POST", json: { email, password } });

  const updateUser = () => {
    const changes = {};
    if (email !== user.email) changes.email = email;
    if (password) changes.password = password;
    if (isAdmin !== user.is_admin) changes.is_admin = isAdmin;
    return callApi(`/admin/users/${user.id}`, {
      method: "PATCH",
      json: changes,
    });
  };

  const { isSaving, error, handleSubmit } = useFormSubmit(async () => {
    await (user ? updateUser() : createUser());
    onSaved();
  });

  const canChangeRole = user && !user.is_owner;
  const isRoleLocked = !user?.is_email_verified && !user?.is_admin;

  return (
    <Dialog title={user ? "Editar usuario" : "Nuevo usuario"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="user-email"
          label="Correo"
          type="email"
          required
          maxLength={255}
          autoComplete="off"
          value={email}
          onChange={setEmail}
          disabled={isSaving || user?.is_owner}
        />
        <TextField
          id="user-password"
          label={user ? "Nueva contraseña (opcional)" : "Contraseña"}
          type="password"
          required={!user}
          minLength={6}
          maxLength={72}
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          disabled={isSaving}
        />
        {canChangeRole && (
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={isAdmin}
              onChange={(event) => setIsAdmin(event.target.checked)}
              disabled={isSaving || isRoleLocked}
            />
            Administrador: puede subir, escanear y editar libros
          </label>
        )}
        {canChangeRole && isRoleLocked && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Podrás hacerlo administrador cuando verifique su correo.
          </p>
        )}
        <ErrorMessage>{error}</ErrorMessage>
        <SubmitButton isSaving={isSaving} />
      </form>
    </Dialog>
  );
}
