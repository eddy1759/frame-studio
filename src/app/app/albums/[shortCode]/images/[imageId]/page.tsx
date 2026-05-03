"use client";

import { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, User, LayoutGrid, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { albumsApi, AlbumDetail, AlbumImageDetail } from "@/lib/api/albums";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function AlbumImageDetailPage({ params }: { params: Promise<{ shortCode: string; imageId: string }> }) {
  const { shortCode, imageId } = use(params);
  const router = useRouter();

  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [imageDetail, setImageDetail] = useState<AlbumImageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const albumData = await albumsApi.getByShortCode(shortCode);
      setAlbum(albumData);
      
      const detail = await albumsApi.getImageDetail(albumData.id, imageId);
      setImageDetail(detail);
    } catch (err: any) {
      console.error("Failed to fetch image detail:", err);
      setError(err.message || "Failed to load image details");
      toast.error("Could not load image details");
    } finally {
      setLoading(false);
    }
  }, [shortCode, imageId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">Loading masterpiece...</p>
      </div>
    );
  }

  if (error || !album || !imageDetail) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
        <p className="text-muted-foreground max-w-md mb-8">{error || "The image you are looking for could not be found."}</p>
        <Button asChild>
          <Link href={`/app/albums/${shortCode}`}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Album
          </Link>
        </Button>
      </div>
    );
  }

  const displayUrl = imageDetail.largeUrl || imageDetail.mediumUrl || imageDetail.thumbnailUrl || "/placeholder.png";

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border/40 px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              href={`/app/albums/${shortCode}`} 
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground border border-transparent hover:border-border/50"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-sm font-bold tracking-tight">Image Detail</h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                From <span className="text-primary">{album.name}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-12 overflow-y-auto">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Image Viewer */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="relative aspect-[4/3] md:aspect-square lg:aspect-auto lg:h-[70vh] rounded-2xl bg-muted/20 border border-border/50 overflow-hidden shadow-2xl flex items-center justify-center group">
              <img 
                src={displayUrl} 
                alt="Framed Artwork" 
                className="max-w-full max-h-full object-contain transition-transform duration-700 group-hover:scale-[1.02]" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
            </div>
          </div>

          {/* Sidebar / Info */}
          <div className="lg:col-span-4 space-y-8">
            <div className="space-y-6 bg-card/50 p-8 rounded-3xl border border-border/40 shadow-sm">
              <div className="space-y-1">
                <h3 className="text-lg font-bold">Contribution Details</h3>
                <p className="text-sm text-muted-foreground">Information about this framed image</p>
              </div>

              <div className="h-px bg-border/40" />

              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/5">
                    <Calendar className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Created On</p>
                    <p className="text-sm font-semibold">{new Date(imageDetail.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-violet-500/10 flex items-center justify-center shrink-0 border border-violet-500/5">
                    <LayoutGrid className="h-4 w-4 text-violet-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Applied Frame</p>
                    <p className="text-sm font-semibold">{album.frame.name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 border border-amber-500/5">
                    <User className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Contributor</p>
                    <p className="text-sm font-semibold">{imageDetail.isImageOwner ? "You" : "Community Member"}</p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button variant="outline" className="w-full justify-start h-11 border-dashed" asChild>
                  <Link href={`/app/albums/${shortCode}`}>
                    <ArrowLeft className="h-4 w-4 mr-2" /> Back to Collection
                  </Link>
                </Button>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10">
              <p className="text-xs text-primary font-medium flex items-center gap-2">
                <AlertCircle className="h-3 w-3" /> Read-only Access
              </p>
              <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                As the album owner, you can view this contribution, but only the original creator can edit or delete the underlying image.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
