const DEFAULT_MESSAGE =
  "No se pudo completar la operación. Inténtalo de nuevo.";
const CONNECTION_MESSAGE =
  "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

const ALREADY_REGISTERED_MESSAGE =
  "Este email ya está registrado. Inicia sesión.";
const EXPIRED_SESSION_MESSAGE =
  "El enlace o la sesión ha caducado. Solicita uno nuevo.";

const MESSAGES_BY_CODE = {
  invalid_credentials: "Email o contraseña incorrectos.",
  email_not_confirmed: "Confirma tu email antes de iniciar sesión.",
  user_already_exists: ALREADY_REGISTERED_MESSAGE,
  email_exists: ALREADY_REGISTERED_MESSAGE,
  email_address_invalid: "El email no es válido.",
  validation_failed: "Revisa los datos ingresados.",
  email_address_not_authorized: "No se pueden enviar correos a este email.",
  weak_password: "La contraseña es demasiado débil. Usa una más segura.",
  same_password: "La nueva contraseña debe ser distinta de la anterior.",
  signup_disabled: "El registro está desactivado en este momento.",
  user_banned: "Esta cuenta está bloqueada.",
  over_request_rate_limit: "Demasiados intentos. Espera unos minutos.",
  over_email_send_rate_limit:
    "Se han enviado demasiados correos. Inténtalo más tarde.",
  otp_expired: EXPIRED_SESSION_MESSAGE,
  session_expired: EXPIRED_SESSION_MESSAGE,
  session_not_found: EXPIRED_SESSION_MESSAGE,
};

export function getAuthErrorMessage(error) {
  const waitSeconds = error.message?.match(/after (\d+) seconds?/)?.[1];
  if (waitSeconds) {
    const unit = waitSeconds === "1" ? "segundo" : "segundos";
    return `Por seguridad, espera ${waitSeconds} ${unit} antes de volver a intentarlo.`;
  }

  if (error.name === "AuthRetryableFetchError") return CONNECTION_MESSAGE;
  if (error.name === "AuthSessionMissingError") return EXPIRED_SESSION_MESSAGE;

  return MESSAGES_BY_CODE[error.code] ?? DEFAULT_MESSAGE;
}
