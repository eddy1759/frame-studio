"use client";

import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";
import { framesApi, Frame } from "@/lib/api/frames";
import { FrameCard } from "@/components/frames/FrameCard";
import { useDebounce } from "@/hooks/use-debounce";
import { Pagination } from "@/components/ui/pagination";

const LIMIT = 12;

interface FramePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (frameId: string) => void;
}

export function FramePickerDialog({ open, onOpenChange, onSelect }: FramePickerDialogProps) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchFrames = useCallback(async () => {
    setLoading(true);
    try {
      const { data, total } = await framesApi.list({
        search: debouncedSearch,
        limit: LIMIT,
        page,
      });
      setFrames(data);
      setTotal(total);
    } catch {
      setFrames([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    if (open) fetchFrames();
  }, [open, fetchFrames]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader onClose={() => onOpenChange(false)}>
          <DialogTitle>Select a Frame</DialogTitle>
        </DialogHeader>
        
        <div className="p-4 border-b border-border/40">
          <Input
            icon={<Search className="h-4 w-4" />}
            placeholder="Search frames by name or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <DialogBody className="flex-1 overflow-y-auto min-h-[400px]">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : frames.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Search className="h-10 w-10 text-muted-foreground/30 mb-4" />
              <p className="text-sm font-medium">No frames found</p>
              <p className="text-xs text-muted-foreground">Try a different search term.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {frames.map((frame) => (
                <div key={frame.id} onClick={() => { onSelect(frame.id); onOpenChange(false); }} className="cursor-pointer">
                  <FrameCard frame={frame} isSelectable />
                </div>
              ))}
            </div>
          )}
        </DialogBody>
        
        {!loading && total > 0 && (
          <div className="p-4 border-t border-border/40 bg-muted/10">
            <Pagination
              page={page}
              totalPages={Math.ceil(total / LIMIT)}
              total={total}
              onPageChange={setPage}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
