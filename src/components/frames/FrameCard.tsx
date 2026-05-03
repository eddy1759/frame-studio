"use client";

import Link from "next/link";
import { Frame as FrameIcon, Bookmark, Crown, Eye } from "lucide-react";
import { Frame } from "@/lib/api/frames";
import { cn } from "@/lib/utils";

export function FrameCard({ 
  frame, 
  onSaveToggle, 
  isSelectable = false 
}: { 
  frame: Frame; 
  onSaveToggle?: (id: string, saved: boolean) => void;
  isSelectable?: boolean;
}) {
  const aspectRatio = frame.aspectRatio || "1:1";
  const [w, h] = aspectRatio.split(":").map(Number);
  const ratio = (h / w) * 100;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border/30 bg-card/60 card-hover">
      {!isSelectable && (
        <Link href={`/frames/${frame.slug}`} className="absolute inset-0 z-10" aria-label={`View ${frame.name}`}>
          <span className="sr-only">View {frame.name}</span>
        </Link>
      )}

      <div
        className="relative flex items-center justify-center bg-muted/20 overflow-hidden"
        style={{ paddingBottom: `${Math.min(ratio, 130)}%` }}
      >
        {frame.thumbnailUrl ? (
          <img
            src={frame.thumbnailUrl}
            alt={frame.name}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-muted/30 to-muted/10">
            <FrameIcon className="h-10 w-10 text-muted-foreground/20" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {frame.isPremium && (
          <div className="absolute top-2.5 right-2.5 z-20 flex h-6 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2 text-[10px] font-bold text-white shadow-lg shadow-amber-500/20">
            <Crown className="h-3 w-3" />
            PRO
          </div>
        )}

        <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5">
          {frame.metadata?.renderMode === "scene" && (
            <span className="rounded-md bg-premium/80 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm border border-white/20 shadow-lg">
              SCENE
            </span>
          )}
          <span className="rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
            {frame.aspectRatio || "1:1"}
          </span>
          {frame.applyCount > 0 && (
            <span className="flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
              <Eye className="h-2.5 w-2.5" />
              {frame.applyCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 overflow-hidden">
            <h3 className="truncate text-sm font-semibold tracking-tight">{frame.name}</h3>
            {frame.categories.length > 0 && (
              <p className="mt-1.5 flex flex-wrap gap-1">
                {frame.categories.slice(0, 2).map(c => (
                  <span key={c.id} className="inline-flex rounded-md bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {c.name}
                  </span>
                ))}
              </p>
            )}
          </div>

          <button
            onClick={(e) => { e.preventDefault(); onSaveToggle?.(frame.id, !frame.isSaved); }}
            className={cn(
              "relative z-20 rounded-full p-1.5 transition-all duration-200",
              frame.isSaved
                ? "text-primary hover:bg-primary/10"
                : "text-muted-foreground/50 hover:text-foreground hover:bg-accent opacity-0 group-hover:opacity-100"
            )}
          >
            <Bookmark className="h-4 w-4" fill={frame.isSaved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </div>
  );
}
