"use client";

import Link from "next/link";
import { ImageRecord } from "@/lib/api/images";
import { RefreshCw, AlertCircle, CheckCircle2, Image as ImageIcon, MoreVertical, Trash2, Layers, Eye, Frame } from "lucide-react";
import { DropdownMenu, DropdownItem } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function formatBytes(b: number) {
  if (b === 0) return "0 B";
  const k = 1024;
  const s = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + " " + s[i];
}

export function ImageCard({ image, onDelete, onReprocess }: {
  image: ImageRecord;
  onDelete?: (id: string) => void;
  onReprocess?: (id: string) => void;
}) {
  const isProcessing = ["pending", "uploaded", "processing"].includes(image.processingStatus);
  const isFailed = image.processingStatus === "failed";

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border/30 bg-card/60 card-hover">
      <Link href={`/app/library/${image.id}`} className="absolute inset-0 z-10" />

      <div className="relative flex aspect-square items-center justify-center bg-muted/10 overflow-hidden">
        {(image.thumbnailUrl || image.variants?.thumbnail?.cdnUrl) ? (
          <img
            src={image.thumbnailUrl || image.variants.thumbnail.cdnUrl}
            alt={image.title || "Image"}
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.03]",
              isProcessing && "opacity-40 grayscale blur-[1px]"
            )}
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2">
            <ImageIcon className="h-8 w-8 text-muted-foreground/20" />
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {isProcessing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/30 backdrop-blur-[2px]">
            <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            <Badge variant="processing" dot className="mt-2">Processing</Badge>
          </div>
        )}

        {isFailed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AlertCircle className="h-7 w-7 text-destructive" />
            <Badge variant="destructive" className="mt-2">Failed</Badge>
          </div>
        )}

        {/* Status badges */}
        <div className="absolute bottom-2 left-2 z-20 flex flex-col gap-1 items-start">
          {image.activeRenderRevision > 0 && !isProcessing && (
            <span className="flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
              <CheckCircle2 className="h-3 w-3 text-success" />
              v{image.activeRenderRevision}
            </span>
          )}
          {image.frameInfo && (
            <span className="flex items-center gap-1 rounded-md bg-primary/80 px-1.5 py-0.5 text-[10px] font-medium text-white shadow-sm backdrop-blur-sm">
              <Frame className="h-3 w-3" />
              <span className="truncate max-w-[80px]">{image.frameInfo.name}</span>
            </span>
          )}
        </div>

        {/* Context menu */}
        <div className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu
            trigger={
              <button className="p-1.5 rounded-md bg-black/50 text-white/80 hover:bg-black/70 backdrop-blur-sm transition-colors">
                <MoreVertical className="h-4 w-4" />
              </button>
            }
          >
            <DropdownItem icon={<Eye className="h-4 w-4" />}>
              <Link href={`/app/library/${image.id}`} className="flex-1">Edit & Details</Link>
            </DropdownItem>
            {image.frameRenderStatus === "ready" && image.finalRender && (
              <DropdownItem 
                icon={<ImageIcon className="h-4 w-4" />} 
                onClick={() => window.open(image.finalRender?.cdnUrl, '_blank')}
              >
                View Final Render
              </DropdownItem>
            )}
            {onReprocess && (
              <DropdownItem icon={<Layers className="h-4 w-4" />} onClick={() => onReprocess(image.id)}>
                Reprocess
              </DropdownItem>
            )}
            {onDelete && (
              <DropdownItem icon={<Trash2 className="h-4 w-4" />} destructive onClick={() => onDelete(image.id)}>
                Delete
              </DropdownItem>
            )}
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col p-3">
        <h3 className="truncate text-sm font-medium tracking-tight" title={image.title || "Untitled"}>
          {image.title || "Untitled"}
        </h3>
        <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{new Date(image.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
          <span>{formatBytes(image.fileSize)}</span>
        </div>
      </div>
    </div>
  );
}
