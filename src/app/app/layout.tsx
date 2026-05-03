"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Images, Bookmark, Sparkles, LayoutGrid, Settings, LogOut,
  ShieldAlert, Frame, Menu, X, FolderOpen,
} from "lucide-react";
import { useEffect, useState } from "react";
import { authApi, SanitizedUser } from "@/lib/api/auth";
import { toast } from "sonner";
import { StorageBar } from "@/components/ui/storage-bar";
import { cn } from "@/lib/utils";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SanitizedUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    authApi.getCurrentSession()
      .then(u => { if (u) setUser(u); else router.push("/login"); })
      .catch(() => router.push("/login"));
  }, [router]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const handleLogout = async () => {
    try { await authApi.logout(); router.push("/"); }
    catch { toast.error("Logout failed"); }
  };

  const navItems = [
    { name: "Library", href: "/app/library", icon: Images },
    { name: "Saved Frames", href: "/app/saved", icon: Bookmark },
    { name: "AI Frames", href: "/app/ai-frames", icon: Sparkles },
    { name: "Albums", href: "/app/albums", icon: FolderOpen },
    { name: "Browse Frames", href: "/frames", icon: LayoutGrid },
  ];

  const NavLink = ({ item }: { item: typeof navItems[0] }) => {
    const isActive = item.href === "/frames"
      ? pathname === "/frames"
      : pathname.startsWith(item.href);
    return (
      <Link
        href={item.href}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
          isActive
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-primary" />
        )}
        <item.icon className={cn("h-[18px] w-[18px] transition-colors", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
        {item.name}
      </Link>
    );
  };

  const userInitials = user?.displayName
    ? user.displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="flex h-14 shrink-0 items-center border-b border-border/30 px-5">
        <Link href="/app/library" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15">
            <Frame className="h-4 w-4 text-primary" />
          </div>
          <span className="font-bold tracking-tight text-sm">Frame Studio</span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        <p className="px-3 mb-2 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">Main</p>
        {navItems.map(item => <NavLink key={item.name} item={item} />)}
      </nav>

      {/* Footer */}
      <div className="mt-auto border-t border-border/30 p-3 space-y-1">
        <StorageBar />

        {user?.role === "admin" && (
          <Link
            href="/admin/frames"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-premium hover:bg-premium/10 transition-colors"
          >
            <ShieldAlert className="h-[18px] w-[18px]" />
            Admin Console
          </Link>
        )}
        <Link
          href="/app/settings"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith("/app/settings")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
          )}
        >
          <Settings className="h-[18px] w-[18px]" />
          Settings
        </Link>

        <div className="h-px bg-border/30 my-1" />

        {/* User */}
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/30 to-violet-500/30 border border-primary/20 text-xs font-bold text-primary">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
            ) : userInitials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{user?.displayName || "User"}</p>
            <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 z-40 hidden h-screen w-[260px] flex-col border-r border-border/30 bg-card/40 backdrop-blur-sm md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setMobileOpen(false)} />
          <aside className="fixed left-0 top-0 bottom-0 w-[280px] flex flex-col bg-card border-r border-border/30 shadow-2xl animate-slide-down z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border/30 bg-background/90 px-4 backdrop-blur-xl md:hidden">
          <button onClick={() => setMobileOpen(true)} className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/app/library" className="flex items-center gap-2">
            <Frame className="h-5 w-5 text-primary" />
            <span className="font-bold text-sm tracking-tight">Frame Studio</span>
          </Link>
          <div className="w-9" />
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="page-enter">{children}</div>
        </main>

        {/* Mobile Tab Bar */}
        <nav className="sticky bottom-0 z-30 flex h-14 border-t border-border/30 bg-background/90 backdrop-blur-xl md:hidden">
          {navItems.slice(0, 4).map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
