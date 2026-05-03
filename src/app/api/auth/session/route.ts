import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("access_token")?.value;

    if (!token) {
      return NextResponse.json({ success: false, error: { message: "Unauthorized" } }, { status: 401 });
    }

    const API_BASE = process.env.API_BASE_URL || "http://localhost:8000/api/v1";
    const backendRes = await fetch(`${API_BASE}/auth/me`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await backendRes.json();

    if (!backendRes.ok || !data.success) {
       // If unauthorized, clear cookies immediately to force relogin
      if (backendRes.status === 401) {
        cookieStore.delete("access_token");
        cookieStore.delete("refresh_token");
      }
      return NextResponse.json(data, { status: backendRes.status });
    }

    return NextResponse.json({ success: true, data: data.data });
  } catch (error) {
    return NextResponse.json({ success: false, error: { message: "Internal Server Error" } }, { status: 500 });
  }
}
