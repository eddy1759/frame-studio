"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi, SanitizedUser } from "@/lib/api/auth";
import { toast } from "sonner";
import { Settings2, LogOut, Trash2, Shield, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<SanitizedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [displayName, setDisplayName] = useState("");
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    authApi.getCurrentSession()
      .then(u => {
        if (u) {
          setUser(u);
          setDisplayName(u.displayName || "");
        } else router.push("/login");
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      setSaving(true);
      const updated = await authApi.updateProfile({ displayName });
      setUser(updated);
      toast.success("Profile updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authApi.logoutAll();
      toast.success("Logged out of all other devices");
    } catch {
      toast.error("Failed to logout from other devices");
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await authApi.deleteAccount();
      toast.success("Account deleted");
      router.push("/");
    } catch {
      toast.error("Failed to delete account");
    }
  };

  if (loading) return <div className="p-8 flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return null;

  return (
    <div className="flex-1 space-y-8 p-6 md:p-8 max-w-4xl mx-auto">
      <div className="border-b border-border/40 pb-6">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Settings2 className="h-6 w-6 text-primary" />
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account profile and security preferences.</p>
      </div>

      <div className="grid gap-8">
        {/* Profile Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <User className="h-5 w-5" /> Profile Information
          </h2>
          <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/30 to-violet-500/30 border border-primary/20 flex items-center justify-center text-xl font-bold text-primary overflow-hidden">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  user.displayName?.charAt(0).toUpperCase() || "?"
                )}
              </div>
              <div>
                <p className="text-sm font-medium">{user.email}</p>
                <div className="flex gap-2 mt-1">
                  <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-mono text-muted-foreground">ID: {user.id}</span>
                  {user.role === 'admin' && (
                    <span className="text-[10px] bg-premium/20 text-premium border border-premium/30 px-2 py-0.5 rounded font-bold">ADMIN</span>
                  )}
                </div>
              </div>
            </div>

            <div className="max-w-md space-y-4">
              <Input 
                label="Display Name" 
                value={displayName} 
                onChange={e => setDisplayName(e.target.value)} 
                placeholder="Your name"
              />
              <Button onClick={handleUpdateProfile} disabled={displayName === user.displayName || !displayName} loading={saving}>
                Save Changes
              </Button>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="h-5 w-5" /> Security
          </h2>
          <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm space-y-6">
            <div>
              <h3 className="font-medium text-sm mb-1">Active Sessions</h3>
              <p className="text-xs text-muted-foreground mb-3">Log out of all other devices except this one.</p>
              <Button variant="outline" onClick={handleLogoutAll}>
                <LogOut className="h-4 w-4 mr-2" /> Log out other devices
              </Button>
            </div>

            <div className="h-px bg-border/50" />

            <div>
              <h3 className="font-medium text-sm text-destructive mb-1">Danger Zone</h3>
              <p className="text-xs text-muted-foreground mb-3">Permanently delete your account and all associated data. This cannot be undone.</p>
              <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete Account
              </Button>
            </div>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Account"
        description="Are you absolutely sure you want to delete your account? This will permanently delete your profile, uploaded images, and generated AI frames. This action cannot be undone."
        confirmLabel="Delete Account"
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
