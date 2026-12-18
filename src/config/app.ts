/** Central configuration. Enterprise endpoints are read from environment variables (see .env.example). */
export const appConfig = {
  name: "NSE AI-KBMS",
  fullName: "NSE AI-Driven IT Knowledge Base Management System",
  /** When set, API services can be pointed at the FastAPI backend in /backend. */
  apiBaseUrl: (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "",
  simulated: true,
};

export const DEMO_USER = { id: "u-km", name: "Kingsley Mark", email: "kingsley.mark@example.test" };
