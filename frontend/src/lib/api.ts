const API = import.meta.env.VITE_API_BASE_URL || "";

const GUEST_TOKEN_KEY = "rizzume_guest_token";

let guestTokenPromise: Promise<string> | null = null;

async function getGuestToken(): Promise<string> {
  const existingToken = localStorage.getItem(GUEST_TOKEN_KEY);
  if (existingToken) return existingToken;

  if (!guestTokenPromise) {
    guestTokenPromise = (async () => {
      const response = await fetch(`${API}/api/guest/session`, { method: "POST" });
      if (!response.ok) {
        throw new Error("Could not create your guest session. Please try again.");
      }

      const data = await response.json();
      if (!data.token || data.token_type !== "bearer") {
        throw new Error("The server returned an invalid guest session.");
      }

      localStorage.setItem(GUEST_TOKEN_KEY, data.token);
      return data.token as string;
    })().finally(() => {
      guestTokenPromise = null;
    });
  }

  return guestTokenPromise;
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await getGuestToken();
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API}${path}`, { ...options, headers });
}

export async function responseError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => null);
  return new Error(body?.detail || fallback);
}

export async function downloadReport(path: string, payload: unknown, filename: string) {
  const response = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw await responseError(response, "Report generation failed.");

  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
