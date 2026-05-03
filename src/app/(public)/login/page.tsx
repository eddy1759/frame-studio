"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { authApi } from "@/lib/api/auth";
import { toast } from "sonner";
import { Frame } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "PROVIDE_YOUR_CLIENT_ID.apps.googleusercontent.com";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("session_expired") === "true") {
      authApi.logout().finally(() => {
        toast.error("Your session expired. Please log in again.");
        window.history.replaceState({}, document.title, "/login");
      });
      return;
    }

    authApi.getCurrentSession()
      .then(u => { 
        if (u) {
          if (u.role === "admin") {
            router.push("/admin/frames");
          } else {
            router.push("/app/library");
          }
        }
      })
      .catch(() => {});
  }, [router]);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse.credential) {
      toast.error("Google sign-in failed");
      return;
    }
    try {
      setLoading(true);
      await authApi.loginWithGoogle({
        token: credentialResponse.credential,
        deviceInfo: { userAgent: window.navigator.userAgent, platform: window.navigator.platform }
      });
      toast.success("Successfully logged in");
      router.push("/app/library");
    } catch (error: any) {
      toast.error(error.message || "Failed to log in");
      setLoading(false);
    }
  };

  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [isAdminMode, setIsAdminMode] = useState(false);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail || !adminPassword) {
      toast.error("Please enter both email and password");
      return;
    }
    try {
      setLoading(true);
      await authApi.loginWithAdminPassword({
        email: adminEmail,
        password: adminPassword,
        deviceInfo: { userAgent: window.navigator.userAgent, platform: window.navigator.platform }
      });
      toast.success("Admin access granted");
      router.push("/admin/frames");
    } catch (error: any) {
      toast.error(error.message || "Admin login failed");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-130px)] items-center justify-center p-4 overflow-hidden">
      {/* Animated background mesh */}
      <div className="absolute inset-0 z-0 flex items-center justify-center opacity-30">
        <div className="absolute h-[500px] w-[500px] rounded-full bg-primary/20 blur-[100px] animate-pulse" />
        <div className="absolute h-[400px] w-[400px] rounded-full bg-violet-500/20 blur-[80px] -translate-x-1/2 translate-y-1/4 animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <div className="glass-card relative z-10 w-full max-w-sm rounded-2xl p-8 shadow-2xl glow-primary">
        <div className="mb-8 flex flex-col items-center justify-center space-y-3 text-center">
          <div className="rounded-xl bg-primary/15 p-3 mb-2 glow-sm">
            <Frame className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isAdminMode ? "Admin Console" : "Welcome back"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdminMode ? "Authorized access only" : "Sign in to your Frame Studio account"}
          </p>
        </div>

        {isAdminMode ? (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Admin Email</label>
              <input 
                type="email" 
                value={adminEmail} 
                onChange={e => setAdminEmail(e.target.value)}
                className="w-full h-11 rounded-xl border border-border/50 bg-background/50 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                placeholder="admin@framestudio.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
              <input 
                type="password" 
                value={adminPassword} 
                onChange={e => setAdminPassword(e.target.value)}
                className="w-full h-11 rounded-xl border border-border/50 bg-background/50 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" variant="premium" className="w-full h-11 shadow-lg" loading={loading}>
              Sign In as Admin
            </Button>
            <button 
              type="button"
              onClick={() => setIsAdminMode(false)}
              className="w-full text-xs text-muted-foreground hover:text-primary transition-colors py-2"
            >
              Back to standard login
            </button>
          </form>
        ) : (
          <div className="flex flex-col space-y-5 items-center">
            <GoogleOAuthProvider clientId={clientId}>
              {loading ? (
                <div className="h-11 w-full flex items-center justify-center rounded-lg border border-border/50 bg-muted/30 shimmer">
                  <span className="text-sm font-medium text-muted-foreground">Authenticating...</span>
                </div>
              ) : (
                <div className="w-full flex justify-center [&>div]:w-full">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => toast.error("Google sign-in failed")}
                    theme="filled_black"
                    shape="rectangular"
                    size="large"
                    logo_alignment="center"
                    width="100%"
                  />
                </div>
              )}
            </GoogleOAuthProvider>
            
            <div className="relative w-full py-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase font-medium">
                <span className="bg-card px-3 text-muted-foreground">
                  Or
                </span>
              </div>
            </div>

            <Button 
              variant="outline" 
              className="w-full h-11 border-border/60 hover:bg-muted/30" 
              onClick={() => setIsAdminMode(true)}
            >
              Sign in as Administrator
            </Button>

            <Button variant="ghost" className="w-full h-11 opacity-50 cursor-not-allowed" disabled title="Coming soon">
              Sign in with Apple
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
