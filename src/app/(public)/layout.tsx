import Link from "next/link";
import { Frame } from "lucide-react";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/30 glass">
        <div className="container mx-auto flex h-14 max-w-screen-2xl items-center justify-between px-4">
          <div className="flex gap-6 md:gap-10">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 transition-transform duration-300 group-hover:scale-110">
                <Frame className="h-4 w-4 text-primary" />
              </div>
              <span className="font-bold text-sm tracking-tight hidden sm:inline-block">Frame Studio</span>
            </Link>

            <nav className="flex items-center gap-1">
              <Link href="/frames" className="px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors">
                Gallery
              </Link>
              <Link href="/albums" className="px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors">
                Albums
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/login" className="px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:inline-flex">
              Log in
            </Link>
            <Link
              href="/app/library"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 transition-all duration-200"
            >
              Go to App
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="page-enter">{children}</div>
      </main>

      <footer className="border-t border-border/30 bg-card/30">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-6 md:h-14 md:flex-row md:py-0">
          <div className="flex items-center gap-2">
            <Frame className="h-4 w-4 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Frame Studio — Professional media framing tool.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/frames" className="hover:text-foreground transition-colors">Gallery</Link>
            <Link href="/albums" className="hover:text-foreground transition-colors">Albums</Link>
            <Link href="/login" className="hover:text-foreground transition-colors">Sign in</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
