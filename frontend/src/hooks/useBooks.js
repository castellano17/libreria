import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./useAuth";

const API_BASE = "/api";

export function useBooks(favorites = []) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    genre: null,
    language: null,
    publisher: null,
    recent: null,
    corrupted: null,
    popular: null,
    favorites: null,
  });
  const [stats, setStats] = useState(null);

  const fetchBooks = useCallback(
    async (pageNum, searchQuery, size, activeFilters) => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: pageNum,
          page_size: size,
        });
        if (searchQuery) params.append("search", searchQuery);
        if (activeFilters?.genre) params.append("genre", activeFilters.genre);
        if (activeFilters?.language)
          params.append("language", activeFilters.language);
        if (activeFilters?.publisher)
          params.append("publisher", activeFilters.publisher);
        if (activeFilters?.recent)
          params.append("recent", activeFilters.recent);
        if (activeFilters?.corrupted)
          params.append("corrupted", activeFilters.corrupted);
        if (activeFilters?.popular)
          params.append("popular", activeFilters.popular);

        const response = await fetch(`${API_BASE}/books?${params}`);
        if (!response.ok) throw new Error("Error al cargar libros");

        const data = await response.json();

        // Si es filtro de favoritos, necesitamos obtener los libros específicos
        if (activeFilters?.favorites === "only" && favorites.length > 0) {
          console.log("Fetching specific favorite books:", favorites);
          // Hacer consultas individuales para cada libro favorito
          const favoriteBooks = [];
          for (const bookId of favorites) {
            try {
              const bookResponse = await fetch(`${API_BASE}/books/${bookId}`);
              if (bookResponse.ok) {
                const book = await bookResponse.json();
                favoriteBooks.push(book);
              }
            } catch (err) {
              console.warn(`Error fetching favorite book ${bookId}:`, err);
            }
          }

          console.log("Fetched favorite books:", favoriteBooks);
          setBooks(favoriteBooks);
          setTotalPages(1); // Solo una página para favoritos
          setTotal(favoriteBooks.length);
          setPage(1);
          return;
        } else if (
          activeFilters?.favorites === "only" &&
          favorites.length === 0
        ) {
          // No hay favoritos
          console.log("No favorites found");
          setBooks([]);
          setTotalPages(0);
          setTotal(0);
          setPage(1);
          return;
        }

        // Para otros filtros, usar la lógica normal
        setBooks(data.items);
        setTotalPages(data.total_pages);
        setTotal(data.total);
        setPage(pageNum);
      } catch (err) {
        setError(err.message);
        setBooks([]);
      } finally {
        setLoading(false);
      }
    },
    [favorites],
  );

  const toggleFavorite = useCallback((bookId) => {
    // Esta función ya no se usa aquí, se maneja en useSupabaseFavorites
    console.warn(
      "toggleFavorite called in useBooks - this should be handled by useSupabaseFavorites",
    );
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/stats`);
      if (response.ok) {
        setStats(await response.json());
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  }, []);

  const handlePageChange = useCallback(
    (newPage) => {
      setPage(newPage);
      fetchBooks(newPage, search, pageSize, filters);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [search, pageSize, filters, fetchBooks],
  );

  const handlePageSizeChange = useCallback(
    (newSize) => {
      setPageSize(newSize);
      setPage(1);
      fetchBooks(1, search, newSize, filters);
    },
    [search, filters, fetchBooks],
  );

  const handleSearch = useCallback(
    (query) => {
      setSearch(query);
      setPage(1);
      fetchBooks(1, query, pageSize, filters);
    },
    [pageSize, filters, fetchBooks],
  );

  const handleFilterChange = useCallback(
    (newFilters) => {
      setFilters(newFilters);
      setPage(1);
      fetchBooks(1, search, pageSize, newFilters);
    },
    [search, pageSize, fetchBooks],
  );

  useEffect(() => {
    fetchBooks(1, "", pageSize, filters);
    fetchStats();
  }, []);

  return {
    books,
    loading,
    error,
    page,
    pageSize,
    totalPages,
    total,
    stats,
    filters,
    handlePageChange,
    handlePageSizeChange,
    handleSearch,
    handleFilterChange,
    search,
    refreshLibrary: () => {
      fetchBooks(page, search, pageSize, filters);
      fetchStats();
    },
  };
}

export function useScanStatus() {
  const [status, setStatus] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const { user, getAccessToken } = useAuth();

  const fetchWithSession = useCallback(async (path, options = {}) => {
    const accessToken = await getAccessToken();
    return fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }, []);

  useEffect(() => {
    setCanScan(false);
    if (!user) return undefined;

    let isCurrentUser = true;
    fetchWithSession("/me")
      .then((response) => (response.ok ? response.json() : null))
      .then((profile) => {
        if (isCurrentUser) setCanScan(Boolean(profile?.can_scan));
      })
      .catch((err) => console.error("Error loading permissions:", err));

    return () => {
      isCurrentUser = false;
    };
  }, [user?.id, fetchWithSession]);

  const checkStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/scan/status`);
      if (response.ok) {
        const data = await response.json();
        setStatus(data);
        setScanning(data.status === "running");
      }
    } catch (err) {
      console.error("Error checking scan status:", err);
    }
  }, []);

  const startScan = useCallback(async () => {
    try {
      const response = await fetchWithSession("/scan", { method: "POST" });
      if (response.ok) {
        setScanning(true);
        checkStatus();
      }
    } catch (err) {
      console.error("Error starting scan:", err);
    }
  }, [checkStatus]);

  const cancelScan = useCallback(async () => {
    try {
      await fetchWithSession("/scan/cancel", { method: "POST" });
    } catch (err) {
      console.error("Error canceling scan:", err);
    }
  }, []);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, [checkStatus]);

  return { status, scanning, canScan, startScan, cancelScan };
}
