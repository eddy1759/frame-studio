import { apiFetch } from "./client";

export interface DeviceInfo {
  userAgent?: string;
  platform?: string;
  appVersion?: string;
}

export interface OAuthLoginDto {
  token: string;
  deviceInfo?: DeviceInfo;
}

export interface SanitizedUser {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  status: string;
  role: string;
  subscriptionActive: boolean;
  storageUsed: number;
  storageLimit: number;
  createdAt: string;
  lastLoginAt: string | null;
  linkedAccounts: Array<{
    provider: string;
    email: string | null;
    linkedAt: string;
  }>;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: SanitizedUser;
  isNewUser: boolean;
}

export interface SessionInfo {
  id: string;
  deviceInfo: DeviceInfo | null;
  ipAddress: string | null;
  createdAt: string;
  current: boolean;
}

export const authApi = {
  // Proxied through Next.js route handlers
  loginWithGoogle: (dto: OAuthLoginDto): Promise<AuthResponse> => {
    return fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error?.message || "Login failed");
      return data.data;
    });
  },

  loginWithAdminPassword: (dto: { email: string; password: string; deviceInfo?: DeviceInfo }): Promise<AuthResponse> => {
    return fetch("/api/auth/admin/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dto),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error?.message || "Admin login failed");
      return data.data;
    });
  },

  getCurrentSession: async () => {
    const res = await fetch("/api/auth/session");
    const data = await res.json();
    if (!res.ok || !data.success) return null;
    return data.data as SanitizedUser;
  },

  logout: async () => {
    return fetch("/api/auth/logout", { method: "POST" });
  },

  // Direct backend calls config that requires authentication
  getProfile: (): Promise<SanitizedUser> => {
    return apiFetch<SanitizedUser>("auth/me", { method: "GET" });
  },

  updateProfile: (data: { displayName?: string; avatarUrl?: string }): Promise<SanitizedUser> => {
    return apiFetch<SanitizedUser>("auth/me", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  getSessions: (): Promise<{ sessions: SessionInfo[] }> => {
    return apiFetch<{ sessions: SessionInfo[] }>("auth/sessions", { method: "GET" });
  },

  revokeSession: (sessionId: string): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>(`auth/sessions/${sessionId}`, { method: "DELETE" });
  },

  logoutAll: (): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>("auth/logout-all", { method: "POST" });
  },

  deleteAccount: (): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>("auth/me", { method: "DELETE" });
  },
};
