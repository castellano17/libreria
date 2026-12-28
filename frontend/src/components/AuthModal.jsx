import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { getAuthErrorMessage } from "../lib/authErrorMessages";
import PasswordInput from "./PasswordInput";

export const AUTH_MODES = {
  LOGIN: "login",
  REGISTER: "register",
  FORGOT_PASSWORD: "forgotPassword",
  NEW_PASSWORD: "newPassword",
};

const MODE_TEXTS = {
  [AUTH_MODES.LOGIN]: {
    title: "Iniciar Sesión",
    submit: "Iniciar Sesión",
    loading: "Iniciando sesión...",
  },
  [AUTH_MODES.REGISTER]: {
    title: "Crear Cuenta",
    submit: "Crear Cuenta",
    loading: "Creando cuenta...",
    success: "Cuenta creada. Revisa tu email para confirmar.",
  },
  [AUTH_MODES.FORGOT_PASSWORD]: {
    title: "Recuperar Contraseña",
    submit: "Enviar enlace",
    loading: "Enviando enlace...",
    success:
      "Si el email está registrado, recibirás un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.",
  },
  [AUTH_MODES.NEW_PASSWORD]: {
    title: "Nueva Contraseña",
    submit: "Guardar contraseña",
    loading: "Guardando contraseña...",
    success: "Contraseña actualizada. Ya puedes cerrar esta ventana.",
  },
};

const EXPIRED_LINK_MESSAGE = {
  type: "error",
  text: "El enlace no es válido o ha caducado. Solicita uno nuevo.",
};

export default function AuthModal({ mode, onModeChange, onClose }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    signIn,
    signUp,
    requestPasswordReset,
    updatePassword,
    hasAuthLinkError,
    user,
  } = useAuth();

  const [message, setMessage] = useState(
    hasAuthLinkError ? EXPIRED_LINK_MESSAGE : null,
  );

  const isOpen = Boolean(mode);
  const isNewPassword = mode === AUTH_MODES.NEW_PASSWORD;
  const isPasswordSaved = isNewPassword && message?.type === "success";

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setMessage(null);
    setLoading(false);
  };

  useEffect(() => {
    if (user && isOpen && !isNewPassword) {
      onClose();
      resetForm();
    }
  }, [user, isOpen, isNewPassword, onClose]);

  const submitByMode = {
    [AUTH_MODES.LOGIN]: () => signIn(email, password),
    [AUTH_MODES.REGISTER]: () => signUp(email, password),
    [AUTH_MODES.FORGOT_PASSWORD]: () => requestPasswordReset(email),
    [AUTH_MODES.NEW_PASSWORD]: () => updatePassword(password),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const { data, error } = await submitByMode[mode]();
      const isSignedIn = Boolean(data?.session);

      if (error) {
        console.error("Auth request failed:", error);
        setMessage({ type: "error", text: getAuthErrorMessage(error) });
      } else if (MODE_TEXTS[mode].success && !isSignedIn) {
        setMessage({ type: "success", text: MODE_TEXTS[mode].success });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Error de conexión" });
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (nextMode) => {
    setPassword("");
    setMessage(null);
    onModeChange(nextMode);
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
      resetForm();
    }
  };

  if (!isOpen) return null;

  const texts = MODE_TEXTS[mode];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative">
        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {texts.loading}
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {texts.title}
          </h2>
          <button
            onClick={handleClose}
            disabled={loading}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 text-gray-500 dark:text-white"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!isNewPassword && (
            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
                required
              />
            </div>
          )}

          {mode !== AUTH_MODES.FORGOT_PASSWORD && !isPasswordSaved && (
            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                {isNewPassword ? "Nueva contraseña" : "Contraseña"}
              </label>
              <PasswordInput
                key={mode}
                id="auth-password"
                value={password}
                onChange={setPassword}
                disabled={loading}
                autoComplete={
                  mode === AUTH_MODES.LOGIN
                    ? "current-password"
                    : "new-password"
                }
              />
            </div>
          )}

          {mode === AUTH_MODES.LOGIN && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => handleModeChange(AUTH_MODES.FORGOT_PASSWORD)}
                disabled={loading}
                className="text-sm text-blue-500 hover:text-blue-600 transition-colors disabled:opacity-50"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          )}

          {message && (
            <div
              className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
                message.type === "success"
                  ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                  : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
              }`}
            >
              {message.text}
            </div>
          )}

          {!isPasswordSaved && (
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {loading ? texts.loading : texts.submit}
            </button>
          )}

          {!isNewPassword && (
            <div className="text-center">
              <button
                type="button"
                onClick={() =>
                  handleModeChange(
                    mode === AUTH_MODES.LOGIN
                      ? AUTH_MODES.REGISTER
                      : AUTH_MODES.LOGIN,
                  )
                }
                disabled={loading}
                className="text-sm text-blue-500 hover:text-blue-600 transition-colors disabled:opacity-50"
              >
                {mode === AUTH_MODES.LOGIN
                  ? "¿No tienes cuenta? Regístrate"
                  : "¿Ya tienes cuenta? Inicia sesión"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
