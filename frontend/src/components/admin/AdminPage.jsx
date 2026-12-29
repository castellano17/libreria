import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../hooks/useAuth";
import BookManager from "./BookManager";
import UserManager from "./UserManager";

const TABS = { BOOKS: "books", USERS: "users" };
const NO_PERMISSIONS = { can_scan: false, can_manage_users: false };

export default function AdminPage() {
  const { user, loading } = useAuth();
  const callApi = useApi();
  const [permissions, setPermissions] = useState(null);
  const [activeTab, setActiveTab] = useState(TABS.BOOKS);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setPermissions(NO_PERMISSIONS);
      return;
    }
    callApi("/me")
      .then(setPermissions)
      .catch(() => setPermissions(NO_PERMISSIONS));
  }, [loading, user?.id, callApi]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between">
          <h1 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
            Administración
          </h1>
          <Link
            to="/"
            className="text-sm text-blue-500 hover:text-blue-600 transition-colors"
          >
            Volver a la biblioteca
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {!permissions && <p className="text-sm text-gray-500">Cargando...</p>}
        {permissions && !permissions.can_scan && (
          <p role="alert" className="text-sm text-gray-700 dark:text-gray-300">
            Inicia sesión como administrador en la biblioteca para ver esta
            página.
          </p>
        )}
        {permissions?.can_scan && (
          <>
            {permissions.can_manage_users && (
              <nav className="flex gap-2 mb-6">
                <TabButton
                  isActive={activeTab === TABS.BOOKS}
                  onClick={() => setActiveTab(TABS.BOOKS)}
                >
                  Libros
                </TabButton>
                <TabButton
                  isActive={activeTab === TABS.USERS}
                  onClick={() => setActiveTab(TABS.USERS)}
                >
                  Usuarios
                </TabButton>
              </nav>
            )}
            {activeTab === TABS.BOOKS ? <BookManager /> : <UserManager />}
          </>
        )}
      </main>
    </div>
  );
}

function TabButton({ isActive, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={isActive}
      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
        isActive
          ? "bg-blue-500 text-white"
          : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
      }`}
    >
      {children}
    </button>
  );
}
