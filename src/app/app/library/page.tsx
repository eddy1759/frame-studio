"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ImageRecord, imagesApi } from "@/lib/api/images";
import { ImageCard } from "@/components/images/ImageCard";
import { UploadDropzone } from "@/components/images/UploadDropzone";
import { Upload, ImageIcon, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/select";
import { toast } from "sonner";

const LIMIT = 24;

export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center min-h-[50vh]"><RefreshCw className="h-8 w-8 animate-spin text-primary" /></div>}>
      <LibraryContent />
    </Suspense>
  );
}

function LibraryContent() {
  const [images, setImages] = useState<ImageRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [polling, setPolling] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const frameId = searchParams.get("frameId");
  const albumShortCode = searchParams.get("albumShortCode");
  const autoUpload = searchParams.get("autoUpload") === "true";

  const fetchImages = useCallback(async () => {
    try {
      const params: Record<string, unknown> = { sortBy: "createdAt", sortOrder: "DESC", limit: LIMIT, page };
      if (statusFilter) params.processingStatus = statusFilter;
      const { data, total } = await imagesApi.list(params);
      setImages(data);
      setTotal(total);
      const needsPolling = data.some(img => 
        ["pending", "uploaded", "processing"].includes(img.processingStatus) ||
        ["processing"].includes(img.frameRenderStatus)
      );
      setPolling(needsPolling);
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { setLoading(true); fetchImages(); }, [fetchImages]);

  useEffect(() => {
    if (autoUpload) {
      setShowUpload(true);
      // Clean up URL to avoid re-opening on refresh
      const params = new URLSearchParams(searchParams.toString());
      params.delete("autoUpload");
      const newQuery = params.toString() ? `?${params.toString()}` : "";
      router.replace(`/app/library${newQuery}`, { scroll: false });
    }
  }, [autoUpload, router, searchParams]);

  useEffect(() => {
    if (!polling) return;
    const interval = setInterval(fetchImages, 3000);
    return () => clearInterval(interval);
  }, [polling, fetchImages]);

  const handleDelete = async (id: string) => {
    try {
      await imagesApi.delete(id);
      toast.success("Image deleted");
      fetchImages();
    } catch { toast.error("Failed to delete image"); }
  };

  const handleReprocess = async (id: string) => {
    try {
      await imagesApi.reprocess(id);
      toast.success("Reprocessing started");
      setPolling(true);
      fetchImages();
    } catch { toast.error("Failed to reprocess"); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="flex-1 space-y-6 p-5 md:p-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Library</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} image{total !== 1 ? "s" : ""} uploaded
            {polling && (
              <span className="inline-flex items-center gap-1 ml-2 text-primary">
                <RefreshCw className="h-3 w-3 animate-spin" /> {images.some(img => img.frameRenderStatus === "processing") ? "Compositing…" : "Processing…"}
              </span>
            )}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Select
            options={[
              { value: "", label: "All statuses" },
              { value: "completed", label: "Completed" },
              { value: "processing", label: "Processing" },
              { value: "failed", label: "Failed" },
            ]}
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-36 hidden sm:flex"
          />
          <Button onClick={() => setShowUpload(true)}>
            <Upload className="h-4 w-4" /> Upload Image
          </Button>
        </div>
      </div>

      {/* Upload modal */}
      {showUpload && (
        <UploadDropzone
          frameId={frameId || undefined}
          albumShortCode={albumShortCode || undefined}
          onClose={() => setShowUpload(false)}
          onSuccess={() => { setShowUpload(false); setLoading(true); fetchImages(); }}
        />
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
        title="Delete Image"
        description="This will permanently delete this image and free up your storage quota. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteTarget) handleDelete(deleteTarget); }}
      />

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : images.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="h-8 w-8 text-muted-foreground/50" />}
          title="No images yet"
          description="Upload your first image to get started with framing. Supports JPEG, PNG, WEBP up to 25MB."
          action={
            <Button onClick={() => setShowUpload(true)}>
              <Upload className="h-4 w-4" /> Upload your first image
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {images.map(image => (
              <ImageCard
                key={image.id}
                image={image}
                onDelete={id => setDeleteTarget(id)}
                onReprocess={handleReprocess}
              />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
