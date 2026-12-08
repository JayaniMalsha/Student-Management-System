"use client";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  input: string,
  init: RequestInit = {},
  retryOnAuthFailure = true
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retryOnAuthFailure && !input.includes("/api/auth/")) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiFetch<T>(input, init, false);
    }
    if (typeof window !== "undefined") {
      window.location.replace(new URL("/login", window.location.origin).toString());
    }
  }

  const json = await res.json().catch(() => null);

  if (!res.ok || !json?.success) {
    const message = json?.error?.message || `Request failed with status ${res.status}`;
    const code = json?.error?.code || "API_ERROR";
    throw new ApiClientError(message, res.status, code, json?.error?.details);
  }

  return json.data as T;
}
