"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { UserAiFrameJobListItem, aiFramesApi } from "@/lib/api/ai-frames";
import { Sparkles, Clock, LayoutTemplate, MoreVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { SkeletonRow } from "@/components/ui/skeleton";

const LIMIT = 15;

export default function AiFramesPage() {
  const [jobs, setJobs] = useState<UserAiFrameJobListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { limit: LIMIT, page };
      if (statusFilter !== "all") params.status = statusFilter;
      const res = await aiFramesApi.listJobs(params);
      setJobs(res.data);
      setTotal(res.meta.pagination.total);
    } catch {
      setJobs([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case "processing":
      case "queued": return <Badge variant="processing" dot className="capitalize">{status}</Badge>;
      case "completed": return <Badge variant="success" dot>Ready to Review</Badge>;
      case "accepted": return <Badge variant="default">Accepted</Badge>;
      case "failed": return <Badge variant="destructive" dot>Failed</Badge>;
      default: return <Badge variant="outline" className="capitalize">{status}</Badge>;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1200px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Frame Generation</h1>
          <p className="text-sm text-muted-foreground mt-1">Create custom premium frames using AI prompts.</p>
        </div>
        
        <Button variant="premium" asChild>
          <Link href="/app/ai-frames/new">
            <Sparkles className="h-4 w-4 mr-2" />
            New AI Frame
          </Link>
        </Button>
      </div>

      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <Tabs
          activeTab={statusFilter}
          onTabChange={(id) => { setStatusFilter(id); setPage(1); }}
          tabs={[
            { id: "all", label: "All Jobs" },
            { id: "processing", label: "Processing" },
            { id: "completed", label: "Ready for Review" },
            { id: "failed", label: "Failed" }
          ]}
        />
      </div>

      {loading ? (
        <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-8 w-8 text-premium" />}
          title={statusFilter === "all" ? "No AI frames generated" : `No ${statusFilter} AI frames`}
          description={statusFilter === "all" ? "Describe the frame you want and let our AI generate it for you." : "Try changing your filter to see more results."}
          action={statusFilter === "all" ? (
            <Button variant="premium" asChild>
              <Link href="/app/ai-frames/new"><Sparkles className="h-4 w-4 mr-2" /> Generate Frame</Link>
            </Button>
          ) : undefined}
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
            {jobs.map((job, idx) => (
              <Link 
                key={job.jobId} 
                href={`/app/ai-frames/${job.jobId}`} 
                className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/30 ${
                  idx !== jobs.length - 1 ? 'border-b border-border/50' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-lg bg-muted p-3 shrink-0 border border-border/50 group-hover:border-primary/30 transition-colors relative">
                    <LayoutTemplate className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    {job.generationMode === "scene" && (
                        <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-premium shadow-sm border border-background" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium tracking-tight text-foreground line-clamp-1">{job.prompt}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(job.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span>•</span>
                      <span className="font-mono bg-background px-1 border border-border/50 rounded">{job.aspectRatio}</span>
                      <span>•</span>
                      <span className="capitalize">{job.generationMode}</span>
                      <span>•</span>
                      <span>{job.latestIterationNumber} iteration{job.latestIterationNumber !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto mt-2 sm:mt-0">
                  <StatusBadge status={job.status} />
                  <div className="text-muted-foreground p-1.5 rounded-md group-hover:bg-background group-hover:text-foreground transition-colors border border-transparent group-hover:border-border/50">
                    <MoreVertical className="h-4 w-4" />
                  </div>
                </div>
              </Link>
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
    </div>
  );
}
