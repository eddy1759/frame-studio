"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { framesApi, Frame } from "@/lib/api/frames";
import { FrameCard } from "@/components/frames/FrameCard";
import { Search, SlidersHorizontal, Loader2, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { useDebounce } from "@/hooks/use-debounce";

const LIMIT = 20;

function FramesGalleryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("categoryId") || "";
  const initialPage = parseInt(searchParams.get("page") || "1", 10);

  const [search, setSearch] = useState(initialSearch);
  const debouncedSearch = useDebounce(search, 400);
  
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [page, setPage] = useState(initialPage);
  
  const [frames, setFrames] = useState<Frame[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    framesApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  const fetchFrames = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { limit: LIMIT, page };
      if (debouncedSearch) params.search = debouncedSearch;
      if (categoryId) params.categoryId = categoryId;
      
      const { data, total } = await framesApi.list(params);
      setFrames(data);
      setTotal(total);

      // Update URL silently
      const sp = new URLSearchParams();
      if (debouncedSearch) sp.set("search", debouncedSearch);
      if (categoryId) sp.set("categoryId", categoryId);
      if (page > 1) sp.set("page", String(page));
      router.replace(`/frames?${sp.toString()}`, { scroll: false });
    } catch {
      setFrames([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryId, page, router]);

  useEffect(() => {
    fetchFrames();
  }, [fetchFrames]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [debouncedSearch, categoryId]);

  return (
    <>
      <div className="mb-8 flex flex-col items-start gap-4 md:flex-row md:items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Frame Gallery</h1>
          <p className="mt-2 text-muted-foreground">
            Discover and apply professional frames to your images.
          </p>
        </div>
        
        <div className="flex w-full flex-col sm:flex-row items-center gap-3 md:w-auto">
          <div className="w-full sm:w-64">
            <Input 
              icon={<Search className="h-4 w-4" />}
              placeholder="Search frames..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              options={[
                { value: "", label: "All Categories" },
                ...categories.map(c => ({ value: c.id, label: c.name }))
              ]}
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : frames.length === 0 ? (
        <EmptyState
          icon={<Search className="h-8 w-8 text-muted-foreground/50" />}
          title="No frames found"
          description="We couldn't find any frames matching your filters. Try adjusting your search criteria."
          action={
            <Button variant="outline" onClick={() => { setSearch(""); setCategoryId(""); }}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {frames.map((frame) => (
              <FrameCard key={frame.id} frame={frame} />
            ))}
          </div>
          <Pagination 
            page={page} 
            totalPages={Math.ceil(total / LIMIT)} 
            total={total} 
            onPageChange={setPage} 
          />
        </div>
      )}
    </>
  );
}

export default function FramesGalleryPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-screen-2xl">
      <Suspense fallback={
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }>
        <FramesGalleryContent />
      </Suspense>
    </div>
  );
}
