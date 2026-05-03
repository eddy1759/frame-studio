"use client";

import { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, LayoutGrid, Share2, FolderOpen, RefreshCw, User, Camera, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { albumsApi, AlbumDetail, AlbumImageItem } from "@/lib/api/albums";
import { authApi, SanitizedUser } from "@/lib/api/auth";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@/components/ui/dialog";

export default function PublicAlbumDetailPage({ params }: { params: Promise<{ shortCode: string }> }) {
  const router = useRouter();
  const { shortCode } = use(params);
  
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [images, setImages] = useState<AlbumImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [session, setSession] = useState<SanitizedUser | null>(null);
  const [showPremiumGate, setShowPremiumGate] = useState(false);

  const fetchAlbumContent = useCallback(async () => {
    try {
      setLoading(true);
      const detail = await albumsApi.getByShortCode(shortCode);
      setAlbum(detail);
      
      setImagesLoading(true);
      const imageRes = await albumsApi.getImages(detail.id, 1, 50);
      setImages(imageRes.data);
    } catch (error) {
      console.error("Failed to fetch album content:", error);
      toast.error("Album not found or unavailable");
    } finally {
      setLoading(false);
      setImagesLoading(false);
    }
  }, [shortCode]);

  useEffect(() => {
    fetchAlbumContent();
  }, [fetchAlbumContent]);

  useEffect(() => {
    authApi.getCurrentSession().then(setSession);
  }, []);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard");
  };

  const handleUseFrame = () => {
    if (!album) return;
    
    if (!session) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (album.frame.isPremium && !session.subscriptionActive) {
      setShowPremiumGate(true);
      return;
    }

    router.push(`/app/library?frameId=${album.frame.id}&albumShortCode=${album.shortCode}&autoUpload=true`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <RefreshCw className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!album) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <FolderOpen className="h-16 w-16 text-muted-foreground/20 mb-4" />
        <h2 className="text-2xl font-bold">Album not found</h2>
        <p className="text-muted-foreground mt-2 max-w-md">This album may have been deleted or is set to private.</p>
        <Button asChild className="mt-8">
          <Link href="/albums">Browse Other Albums</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Header */}
      <div className="relative border-b border-border/40 bg-muted/5 py-12 md:py-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:20px_20px]" />
        </div>
        
        <div className="container mx-auto px-4 max-w-screen-xl relative z-10">
          <Link href="/albums" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-8 group">
            <ArrowLeft className="h-4 w-4 mr-2 transition-transform group-hover:-translate-x-1" />
            Back to Public Gallery
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-bold text-primary uppercase tracking-widest mb-3">
                <Camera className="h-4 w-4" /> Collection
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">{album.name}</h1>
              {album.description && (
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed max-w-xl">{album.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                    {album.owner.avatarUrl ? (
                      <img src={album.owner.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <span className="font-semibold">{album.owner.displayName || "Anonymous"}</span>
                </div>
                <div className="h-4 w-px bg-border/50 hidden sm:block" />
                <div className="text-muted-foreground">
                  <span className="font-bold text-foreground">{album.stats.renderCount}</span> framed images
                </div>
                <div className="h-4 w-px bg-border/50 hidden sm:block" />
                <div className="text-muted-foreground">
                  Created <span className="text-foreground">{new Date(album.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <Button 
                size="lg"
                className="w-full md:w-auto h-12 px-8 shadow-md bg-premium hover:bg-premium/90 text-white border-none group"
                onClick={handleUseFrame}
              >
                <LayoutGrid className="h-4 w-4 mr-2 transition-transform group-hover:scale-110" /> 
                Use This Frame
                {album.frame.isPremium && <Crown className="h-3.5 w-3.5 ml-2 text-white/80" />}
              </Button>

              <Button 
                variant="outline" 
                className="w-full md:w-auto h-12 px-8 shadow-sm bg-background border-border hover:bg-muted/50"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4 mr-2" /> Share Collection
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Image Grid */}
      <div className="container mx-auto px-4 py-16 max-w-screen-xl">
        {imagesLoading && images.length === 0 ? (
          <div className="flex justify-center p-20">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground/30" />
          </div>
        ) : images.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 border border-dashed border-border/50 rounded-3xl bg-card text-center">
            <LayoutGrid className="h-16 w-16 text-muted-foreground/20 mb-4" />
            <h3 className="text-xl font-semibold mb-2">No images yet</h3>
            <p className="text-muted-foreground">This album is waiting for its first masterpiece.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img) => (
              <div 
                key={img.id} 
                className="group relative flex flex-col transition-all duration-500 hover:-translate-y-2"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted/20 border border-border/50 shadow-lg group-hover:shadow-2xl group-hover:border-primary/20 transition-all duration-500">
                  <img 
                    src={img.mediumUrl || img.thumbnailUrl || "/placeholder.png"} 
                    alt="Framed Memory" 
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                    <p className="text-white font-medium text-sm">Framed on {new Date(img.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showPremiumGate} onOpenChange={setShowPremiumGate}>
        <DialogContent className="max-w-md">
          <DialogHeader onClose={() => setShowPremiumGate(false)}>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-premium" />
              Premium Frame
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="text-center py-8">
            <div className="h-20 w-20 rounded-full bg-premium/10 flex items-center justify-center mx-auto mb-6">
              <Crown className="h-10 w-10 text-premium" />
            </div>
            <h3 className="text-xl font-bold mb-2">Upgrade to Pro</h3>
            <p className="text-muted-foreground leading-relaxed">
              This stunning frame is a premium-only feature. Upgrade your subscription to unlock this and hundreds of other exclusive frames.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPremiumGate(false)}>Maybe Later</Button>
            <Button className="bg-premium hover:bg-premium/90 text-white" onClick={() => router.push('/app/settings')}>
              View Plans
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
