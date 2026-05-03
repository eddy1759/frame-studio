import { NextResponse, type NextRequest } from "next/server";

const API_BASE = process.env.API_BASE_URL || "http://localhost:8000/api/v1";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Only protect /app, /admin routes
  if (!pathname.startsWith("/app") && !pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const accessToken = req.cookies.get("access_token")?.value;
  const refreshToken = req.cookies.get("refresh_token")?.value;

  // No tokens at all -> redirect to login
  if (!accessToken && !refreshToken) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // We have no access token but have a refresh token — perform a refresh
  if (!accessToken && refreshToken) {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const payload = data.data;
        const response = NextResponse.next();

        response.cookies.set("access_token", payload.accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: payload.expiresIn,
          path: "/",
        });

        response.cookies.set("refresh_token", payload.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 30 * 24 * 60 * 60, // 30 days
          path: "/",
        });

        return response;
      } else {
        // Refresh failed, clear tokens and redirect
        const response = NextResponse.redirect(new URL("/login", req.url));
        response.cookies.delete("access_token");
        response.cookies.delete("refresh_token");
        return response;
      }
    } catch (e) {
      // Backend completely down
      const response = NextResponse.redirect(new URL("/login", req.url));
      response.cookies.delete("access_token");
      response.cookies.delete("refresh_token");
      return response;
    }
  }

  // We have accessToken. If route is /admin, do a quick JWT payload check
  // (backend enforces real security — this is just a UX guard)
  if (pathname.startsWith("/admin") && accessToken) {
    try {
      const parts = accessToken.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], "base64").toString());
        if (payload.role !== "admin") {
          return NextResponse.redirect(new URL("/app/library", req.url));
        }
      }
    } catch (e) {
      // Ignore parse error, let backend reject it
    }
  }

  return NextResponse.next();
}
