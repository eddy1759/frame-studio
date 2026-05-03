import { toast } from "sonner";

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta: { requestId: string; timestamp: string };
}

export interface ApiError {
  success: false;
  error: { code: string; message: string; statusCode: number };
  meta: { requestId: string; timestamp: string };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export class ApiClientError extends Error {
  code: string;
  statusCode: number;

  constructor(message: string, code: string, statusCode: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const getBaseUrl = () => {
  // If running on the server
  if (typeof window === "undefined") {
    return process.env.API_BASE_URL || "http://localhost:8000/api/v1";
  }
  // Client-side requests relative to NEXT_PUBLIC_API_URL or defaults
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
};

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${getBaseUrl()}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  // Standardize headers
  const headers = new Headers(options.headers || {});
  
  // If we are passing FormData, do not set Content-Type so browser sets boundary
  if (!(options.body instanceof FormData)) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  // Include credentials for cookies (auth)
  const fetchOptions: RequestInit = {
    ...options,
    headers,
    credentials: options.credentials ?? "include",
  };

  // Extract access token from cookies if on client and attach as Bearer
  if (typeof window !== "undefined") {
    const match = document.cookie.match(new RegExp("(^| )access_token=([^;]+)"));
    if (match && match[2]) {
      headers.set("Authorization", `Bearer ${match[2]}`);
    }
    console.log("[apiFetch] Request to", url);
    console.log("[apiFetch] document.cookie:", document.cookie);
    console.log("[apiFetch] Auth header set:", headers.get("Authorization") ? "Yes" : "No");
  }

  try {
    const response = await fetch(url, fetchOptions);

    // 204 No Content — no body to parse (e.g. DELETE)
    if (response.status === 204) {
      return undefined as T;
    }

    const json: ApiResponse<T> = await response.json();

    if (!response.ok || !json.success) {
      const errorPayload = !json.success
        ? json.error
        : { code: "UNKNOWN_ERROR", message: "An unknown error occurred", statusCode: response.status };
      
      if (errorPayload.statusCode === 401 && typeof window !== "undefined") {
        if (!window.location.pathname.includes("/login")) {
          window.location.href = "/login?session_expired=true";
        }
      }

      throw new ApiClientError(
        errorPayload.message,
        errorPayload.code,
        errorPayload.statusCode
      );
    }

    return json.data;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    throw new ApiClientError(
      error instanceof Error ? error.message : "Network error",
      "NETWORK_ERROR",
      500
    );
  }
}
