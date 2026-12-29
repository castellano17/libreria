import { useCallback } from "react";
import { useAuth } from "./useAuth";

const API_BASE = "/api";

export function useApi() {
  const { getAccessToken } = useAuth();

  return useCallback(async (path, { method = "GET", json, form } = {}) => {
    const headers = { Authorization: `Bearer ${await getAccessToken()}` };
    if (json) headers["Content-Type"] = "application/json";

    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: json ? JSON.stringify(json) : form && toFormData(form),
    });
    return readResponse(response);
  }, []);
}

function toFormData(fields) {
  const formData = new FormData();
  Object.entries(fields).forEach(([name, value]) => {
    if (value) formData.append(name, value);
  });
  return formData;
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  const message =
    typeof data.detail === "string"
      ? data.detail
      : `Revisa los datos e inténtalo de nuevo (${response.status})`;
  throw Object.assign(new Error(message), { status: response.status });
}
