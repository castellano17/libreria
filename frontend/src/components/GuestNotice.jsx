export default function GuestNotice({ onOpenLogin, onOpenRegister }) {
  return (
    <div className="mb-4 p-3 sm:p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs sm:text-sm text-amber-800 dark:text-amber-200">
      <p>
        Sin una cuenta puedes descargar los libros y leerlos en línea, pero no
        enviarlos a tu Kindle.
      </p>
      <div className="flex gap-4 mt-2 font-medium">
        <button
          type="button"
          onClick={onOpenRegister}
          className="underline hover:text-amber-900 dark:hover:text-amber-100"
        >
          Registrarse
        </button>
        <button
          type="button"
          onClick={onOpenLogin}
          className="underline hover:text-amber-900 dark:hover:text-amber-100"
        >
          Iniciar Sesión
        </button>
      </div>
    </div>
  );
}
