"use client";

import { use, useEffect, useState } from "react";
import { Frame, framesApi } from "@/lib/api/frames";
import { ArrowLeft, Crown, Eye, Share2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function PublicFrameDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const { slug } = use(params);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    framesApi.getBySlug(slug).then(res => {
      setFrame(res);
      setLoading(false);
    }).catch(() => {
      setFrame(null);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-screen-xl animate-pulse">
        <div className="h-6 w-24 bg-muted rounded mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-square bg-muted rounded-xl" />
          <div className="space-y-6">
            <div className="h-10 w-3/4 bg-muted rounded" />
            <div className="h-4 w-full bg-muted rounded" />
            <div className="h-4 w-5/6 bg-muted rounded" />
            <div className="h-12 w-48 bg-muted rounded mt-8" />
          </div>
        </div>
      </div>
    );
  }

  if (!frame) {
    return (
      <div className="container mx-auto px-4 py-24 max-w-screen-xl flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-destructive/10 p-6 mb-6">
          <AlertCircle className="h-12 w-12 text-destructive" />
        </div>
        <h1 className="text-3xl font-bold mb-4">Frame Not Found</h1>
        <p className="text-muted-foreground max-w-md mb-8">The frame you're looking for doesn't exist or has been removed.</p>
        <Button asChild>
          <Link href="/frames">Back to Gallery</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-screen-xl">
      <Link href="/frames" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-8 group">
        <ArrowLeft className="h-4 w-4 mr-2 transition-transform group-hover:-translate-x-1" />
        Back to Gallery
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
        {/* Left: Image Preview */}
        <div className="relative rounded-2xl bg-muted/10 border border-border/50 p-6 md:p-12 flex items-center justify-center overflow-hidden pattern-dots">
          <div className="relative shadow-2xl">
            {frame.thumbnailUrl ? (
              <img src={frame.thumbnailUrl} alt={frame.name} className="max-w-full max-h-[60vh] object-contain rounded-sm" />
            ) : (
              <div className="aspect-square w-64 bg-card border border-border flex items-center justify-center text-muted-foreground">
                No Preview
              </div>
            )}
            
            {frame.isPremium && (
              <div className="absolute -top-4 -right-4 z-20 flex h-8 items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 text-xs font-bold text-white shadow-lg shadow-amber-500/20 glow-sm">
                <Crown className="h-4 w-4" />
                PREMIUM
              </div>
            )}
          </div>
        </div>

        {/* Right: Details */}
        <div className="flex flex-col space-y-8">
          <div>
            <div className="flex flex-wrap gap-2 mb-4">
              {frame.categories.map(c => (
                <span key={c.id} className="inline-flex rounded-md bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {c.name}
                </span>
              ))}
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">{frame.name}</h1>
            
            <p className="text-lg text-muted-foreground leading-relaxed">
              {frame.description || "A beautiful frame to enhance your images. Apply this frame to your photos in Frame Studio."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 py-6 border-y border-border/40">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Aspect Ratio</p>
              <p className="text-lg font-semibold font-mono">{frame.aspectRatio || "1:1"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Orientation</p>
              <p className="text-lg font-semibold capitalize">{frame.orientation}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Dimensions</p>
              <p className="text-lg font-semibold">{frame.width} × {frame.height}px</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Usage</p>
              <p className="text-lg font-semibold flex items-center gap-2">
                <Eye className="h-5 w-5 text-muted-foreground" />
                {frame.applyCount.toLocaleString()} applies
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Button 
              size="lg" 
              className="flex-1 text-base h-12" 
              onClick={() => router.push(`/app/library?frameId=${frame.id}`)}
            >
              Use this Frame
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-6" onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Link copied!");
            }}>
              <Share2 className="h-5 w-5 mr-2" />
              Share
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
