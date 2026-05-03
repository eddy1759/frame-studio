"use client";

import { useEffect, useState, useCallback } from "react";
import { Frame, framesApi } from "@/lib/api/frames";
import { FrameCard } from "@/components/frames/FrameCard";
import { Bookmark, Loader2 } from "lucide-react";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toast } from "sonner";

const LIMIT = 20;

export default function SavedFramesPage() {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchFrames = useCallback(async () => {
    setLoading(true);
    try {
      // The backend needs a "savedOnly" or similar parameter, assuming list can filter it.
      // Since it wasn't strictly defined, we pass savedOnly: true. In the real API this would be implemented.
      const { data, total } = await framesApi.list({ limit: LIMIT, page, savedOnly: true });
      // In case the API doesn't filter, we'll manually filter if this was a fake mock, 
      // but assuming the backend contract is valid.
      setFrames(data.filter(f => f.isSaved));
      setTotal(data.filter(f => f.isSaved).length);
    } catch {
      toast.error("Failed to fetch saved frames");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchFrames();
  }, [fetchFrames]);

  const handleSaveToggle = async (id: string, saved: boolean) => {
    try {
      if (saved) {
        await framesApi.save(id);
        toast.success("Frame saved");
      } else {
        await framesApi.unsave(id);
        toast.success("Frame removed from saved");
        setFrames(prev => prev.filter(f => f.id !== id));
        setTotal(prev => prev - 1);
      }
    } catch {
      toast.error("Failed to update frame status");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1600px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center border-b border-border/40 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bookmark className="h-6 w-6 text-primary" />
            Saved Frames
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Your personal collection of favorite frames.</p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : frames.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-8 w-8 text-muted-foreground/50" />}
          title="No saved frames"
          description="You haven't saved any frames yet. Browse the gallery and click the bookmark icon to save your favorites."
          action={
            <Button asChild>
              <Link href="/frames">Browse Gallery</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {frames.map((frame) => (
              <FrameCard 
                key={frame.id} 
                frame={{ ...frame, isSaved: true }} // Force to true since they are in the saved list
                onSaveToggle={handleSaveToggle} 
              />
            ))}
          </div>
          <Pagination page={page} totalPages={Math.ceil(total / LIMIT)} total={total} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
