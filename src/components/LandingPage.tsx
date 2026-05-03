"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { 
  Upload, 
  Layers, 
  Download, 
  ArrowRight, 
  ChevronDown, 
  Sparkles, 
  LayoutGrid, 
  Camera, 
  ShieldCheck,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { framesApi, Frame } from "@/lib/api/frames";
import { albumsApi, AlbumSearchItem } from "@/lib/api/albums";
import { cn } from "@/lib/utils";

export default function LandingClient() {
  const [popularFrames, setPopularFrames] = useState<Frame[]>([]);
  const [featuredAlbums, setFeaturedAlbums] = useState<AlbumSearchItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Intersection Observer for reveal animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [frames, albumsRes] = await Promise.all([
          framesApi.getPopular(6),
          albumsApi.search({ limit: 3 })
        ]);
        setPopularFrames(frames);
        setFeaturedAlbums(albumsRes.data);
      } catch (err) {
        console.error("Failed to fetch landing data", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="flex flex-col">
      {/* §1 Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center pt-20 pb-32 overflow-hidden">
        {/* Animated Background Orbs */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 h-[500px] w-[500px] rounded-full bg-primary/10 blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 h-[600px] w-[600px] rounded-full bg-violet-600/10 blur-[150px] animate-pulse" style={{ animationDelay: "2s" }} />
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff03_1px,transparent_1px)] [background-size:32px_32px] opacity-40" />
        </div>

        <div className="container mx-auto px-4 z-10 text-center">
          <div className="reveal space-y-8 max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-premium/10 border border-premium/20 text-xs font-bold text-premium uppercase tracking-widest mb-4">
              <Sparkles className="h-3 w-3" /> Professional Media Framing
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-[1.1]">
              Frame Every Moment <br />
              <span className="text-gradient">With Precision</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Transform your digital memories into professional-grade masterpieces with our cinematic framing engine and AI-powered compositing tools.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button size="lg" className="w-full sm:w-auto h-13 px-10 text-base" asChild>
                <Link href="/app/library">Start Creating Now</Link>
              </Button>
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-13 px-10 text-base border-white/10" asChild>
                <Link href="/frames">Browse Gallery</Link>
              </Button>
            </div>
          </div>

          {/* Hero Mockup Image */}
          <div className="reveal mt-20 max-w-5xl mx-auto" style={{ transitionDelay: "0.2s" }}>
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 to-violet-500/30 rounded-2xl blur-2xl opacity-20 group-hover:opacity-40 transition duration-1000"></div>
              <div className="relative glass-card rounded-2xl overflow-hidden shadow-2xl border-white/5">
                <img 
                  src="/hero_mockup_1777812639522.png" 
                  alt="Frame Studio Interface" 
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>
          </div>

          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce opacity-40">
            <ChevronDown className="h-6 w-6" />
          </div>
        </div>
      </section>

      {/* §2 Featured Frames Showcase */}
      <section className="py-24 md:py-32 bg-muted/5 relative">
        <div className="container mx-auto px-4">
          <div className="reveal mb-16 space-y-4">
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Trending Frames</p>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Curated by our community</h2>
              <Link href="/frames" className="text-sm font-medium text-primary hover:underline flex items-center gap-1 group">
                Explore all 500+ frames <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/5] rounded-xl bg-card/40 animate-pulse border border-white/5" />
              ))
            ) : (
              popularFrames.map((frame, i) => (
                <Link 
                  key={frame.id} 
                  href={`/frames/${frame.slug}`}
                  className="reveal group relative aspect-[4/5] rounded-xl overflow-hidden glass-card card-hover"
                  style={{ transitionDelay: `${i * 0.1}s` }}
                >
                  <img 
                    src={frame.thumbnailUrl || "/placeholder.png"} 
                    alt={frame.name}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                    <p className="text-xs font-bold text-white truncate">{frame.name}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* §3 How It Works */}
      <section className="py-24 md:py-32">
        <div className="container mx-auto px-4">
          <div className="reveal text-center mb-20 space-y-4">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight">The Art of Compositing</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">Three simple steps to professional-grade framed media.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {[
              { 
                icon: Upload, 
                title: "Upload & Secure", 
                desc: "Upload your high-res photos or 360° panoramas. We handle secure storage and metadata extraction automatically.",
                color: "text-blue-400",
                bg: "bg-blue-400/10"
              },
              { 
                icon: Layers, 
                title: "Choose Your Frame", 
                desc: "Select from hundreds of curated digital frames. From classic ornate gold to modern brutalist minimalist designs.",
                color: "text-primary",
                bg: "bg-primary/10"
              },
              { 
                icon: Download, 
                title: "Export & Share", 
                desc: "Our engine renders a high-fidelity composite in seconds. Share your collection via public albums or download for print.",
                color: "text-violet-400",
                bg: "bg-violet-400/10"
              }
            ].map((step, i) => (
              <div 
                key={i} 
                className="reveal glass-card p-10 rounded-3xl space-y-6 relative overflow-hidden group"
                style={{ transitionDelay: `${i * 0.2}s` }}
              >
                <div className={cn("inline-flex p-4 rounded-2xl mb-2 transition-transform group-hover:scale-110 duration-500", step.bg)}>
                  <step.icon className={cn("h-8 w-8", step.color)} />
                </div>
                <div className="absolute top-8 right-10 text-6xl font-black text-white/[0.03] select-none">0{i + 1}</div>
                <h3 className="text-2xl font-bold">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* §4 Community Albums */}
      {featuredAlbums.length > 0 && (
        <section className="py-24 md:py-32 bg-muted/5">
          <div className="container mx-auto px-4">
            <div className="reveal flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-premium uppercase tracking-widest">Public Collections</p>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Community Albums</h2>
              </div>
              <Link href="/albums" className="text-sm font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 group">
                View All Albums <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {featuredAlbums.map((album, i) => (
                <Link 
                  key={album.id} 
                  href={`/albums/${album.shortCode}`} 
                  className="reveal group relative aspect-[16/10] rounded-2xl overflow-hidden glass-card card-hover"
                  style={{ transitionDelay: `${i * 0.15}s` }}
                >
                  <img 
                    src={album.coverThumbnailUrl || "/placeholder.png"} 
                    alt={album.name} 
                    className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute bottom-6 left-6 right-6">
                    <h3 className="font-bold text-xl text-white mb-2">{album.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-white/60">
                      <Camera className="h-3 w-3" /> {album.renderCount} renders
                      <span className="w-1 h-1 rounded-full bg-white/20" />
                      <span>by {album.owner.displayName || "Artist"}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Features Grid - Quick Hits */}
      <section className="py-24 md:py-32 border-t border-white/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
            {[
              { icon: ShieldCheck, title: "Private by Default", desc: "Your images stay yours." },
              { icon: Zap, title: "GPU Rendering", desc: "Instant high-res results." },
              { icon: Camera, title: "360° Support", desc: "Full panoramic framing." },
              { icon: LayoutGrid, title: "Batch Processing", desc: "Frame hundreds at once." }
            ].map((f, i) => (
              <div key={i} className="reveal space-y-3" style={{ transitionDelay: `${i * 0.1}s` }}>
                <f.icon className="h-6 w-6 text-primary mb-2" />
                <h4 className="font-bold text-sm">{f.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* §5 Final CTA Block */}
      <section className="py-24 md:py-40">
        <div className="container mx-auto px-4">
          <div className="reveal relative max-w-5xl mx-auto rounded-[32px] p-12 md:p-20 text-center overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-violet-500/5 to-transparent z-0" />
            <div className="absolute -top-24 -right-24 h-64 w-64 bg-premium/10 blur-[80px] group-hover:bg-premium/20 transition-colors duration-1000" />
            <div className="absolute -bottom-24 -left-24 h-64 w-64 bg-primary/10 blur-[80px] group-hover:bg-primary/20 transition-colors duration-1000" />
            
            {/* Gradient border effect */}
            <div className="absolute inset-0 rounded-[32px] border border-white/5 z-10" />
            
            <div className="relative z-20 space-y-10">
              <h2 className="text-4xl md:text-6xl font-bold tracking-tight">
                Ready to <span className="text-gradient">elevate</span> your images?
              </h2>
              <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                Join thousands of creators using Frame Studio to showcase their best work in style.
              </p>
              <div className="pt-4">
                <Button variant="premium" size="lg" className="h-14 px-12 text-lg font-bold shadow-2xl glow-premium" asChild>
                  <Link href="/login">Get Started Free</Link>
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-50">
                No credit card required • Unlimited free trials
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
