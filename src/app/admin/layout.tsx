"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Images, Frame, Sparkles, Settings, LogOut,
  ShieldAlert, ArrowLeft, Menu, Tags,
} from "lucide-react";
import { useEffect, useState } from "react";
import { authApi, SanitizedUser } from "@/lib/api/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SanitizedUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    authApi.getCurrentSession()
      .then(u => {
        if (!u || u.role !== "admin") router.push("/app/library");
        else setUser(u);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const handleLogout = async () => {
    try { await authApi.logout(); router.push("/"); }
    catch { toast.error("Logout failed"); }
  };

  const navItems = [
    { name: "Frames", href: "/admin/frames", icon: Frame },
    { name: "Images", href: "/admin/images", icon: Images },
    { name: "AI Jobs", href: "/admin/ai-frames", icon: Sparkles },
    { name: "Taxonomy", href: "/admin/settings", icon: Tags },
  ];

  const NavLink = ({ item }: { item: typeof navItems[0] }) => {
    const isActive = pathname.startsWith(item.href);
    return (
      <Link
        href={item.href}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
          isActive
            ? "bg-premium/10 text-premium border border-premium/15"
            : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
        )}
      >
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-premium" />
        )}
        <item.icon className={cn("h-[18px] w-[18px]", isActive ? "text-premium" : "text-muted-foreground")} />
        {item.name}
      </Link>
    );
  };

  const SidebarContent = () => (
    <>
      <div className="flex h-14 shrink-0 items-center border-b border-premium/10 px-5">
        <Link href="/admin/frames" className="flex items-center gap-2.5 text-premium">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-premium/15">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <span className="font-bold tracking-tight text-sm">Admin Console</span>
        </Link>
      </div>

      <div className="h-0.5 bg-gradient-to-r from-amber-500/40 via-orange-500/40 to-transparent" />

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        <p className="px-3 mb-2 text-[10px] font-semibold text-premium/40 uppercase tracking-widest">Management</p>
        {navItems.map(item => <NavLink key={item.name} item={item} />)}
      </nav>

      <div className="mt-auto border-t border-border/30 p-3 space-y-0.5">
        <Link
          href="/app/library"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
          Back to App
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Log out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 z-40 hidden h-screen w-[260px] flex-col border-r border-border/30 bg-[#0d0907]/80 backdrop-blur-sm md:flex">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setMobileOpen(false)} />
          <aside className="fixed left-0 top-0 bottom-0 w-[280px] flex flex-col bg-[#0d0907] border-r border-border/30 shadow-2xl animate-slide-down z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border/30 bg-background/90 px-4 backdrop-blur-xl md:hidden">
          <button onClick={() => setMobileOpen(true)} className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 text-premium">
            <ShieldAlert className="h-5 w-5" />
            <span className="font-bold text-sm">Admin</span>
          </div>
          <Link href="/app/library" className="p-2 text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="page-enter">{children}</div>
        </main>

        <nav className="sticky bottom-0 z-30 flex h-14 border-t border-border/30 bg-[#0d0907]/90 backdrop-blur-xl md:hidden">
          {navItems.map(item => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={cn("flex flex-1 flex-col items-center justify-center gap-0.5", isActive ? "text-premium" : "text-muted-foreground")}>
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
