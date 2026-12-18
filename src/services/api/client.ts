/**
 * API integration placeholder.
 *
 * The prototype reads and writes an in-app mock store (src/store). Each module has a
 * matching REST endpoint in the FastAPI backend (/backend). To switch a module to
 * the real API, call `request()` from its service instead of the store.
 *
 *   GET  /api/articles            GET  /api/incidents         GET  /api/alerts
 *   POST /api/articles            POST /api/incidents/draft   POST /api/assistant/ask
 *   POST /api/articles/{id}/review                            GET  /api/audit
 */
import { appConfig } from "@/config/app";

export async function request<T>(path: string, init?: RequestInit, role?: string): Promise<T> {
  if (!appConfig.apiBaseUrl) throw new Error("VITE_API_BASE_URL is not configured");
  const res = await fetch(`${appConfig.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      // Demo only. Production sends a Microsoft Entra ID bearer token instead.
      ...(role ? { "X-Demo-Role": role } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as T;
}
