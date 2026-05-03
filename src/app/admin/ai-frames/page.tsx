"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminAiFrameJobListItem, adminApi } from "@/lib/api/admin";
import { toast } from "sonner";
import { Search, Sparkles, AlertCircle, RefreshCw, Trash2, Crown, Layout, Eye, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import Link from "next/link";

const LIMIT = 20;

export default function AdminAiJobsPage() {
  const [jobs, setJobs] = useState<AdminAiFrameJobListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminApi.listAiJobs({ limit: LIMIT, page, search });
      setJobs(res.data);
      setTotal(res.meta.pagination.total);
    } catch {
      toast.error("Failed to fetch AI jobs");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleRetry = async (id: string) => {
    try {
      await adminApi.retryAiJob(id);
      toast.success("Job retry triggered");
      fetchJobs();
    } catch {
      toast.error("Failed to retry job");
    }
  };

  const handlePromote = async (id: string) => {
    try {
      await adminApi.promoteAiJob(id);
      toast.success("Frame promoted to system gallery!");
      fetchJobs();
    } catch (e: any) {
      toast.error(e.message || "Failed to promote frame");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.hardDeleteAiJob(deleteTarget);
      toast.success("Job permanently deleted");
      setDeleteTarget(null);
      fetchJobs();
    } catch {
      toast.error("Failed to delete job");
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case "processing":
      case "queued": return <Badge variant="processing" dot className="capitalize">{status}</Badge>;
      case "completed": return <Badge variant="success" dot>Review</Badge>;
      case "accepted": return <Badge variant="default">Accepted</Badge>;
      case "failed": return <Badge variant="destructive" dot>Failed</Badge>;
      default: return <Badge variant="outline" className="capitalize">{status}</Badge>;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-premium flex items-center gap-2">
            <Sparkles className="h-6 w-6" /> AI Jobs Monitor
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Monitor user AI generations, resolve failures, and promote good frames.</p>
        </div>

        <Button asChild variant="premium">
            <Link href="/admin/ai-frames/new">
                <Plus className="h-4 w-4 mr-2" /> Generate Scene
            </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
        <div className="w-full md:w-96">
          <Input 
            icon={<Search className="h-4 w-4" />}
            placeholder="Search by Job ID or prompt..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchJobs()}
          />
        </div>
        <Button variant="outline" onClick={fetchJobs}>Search</Button>
      </div>

      <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground text-xs uppercase border-b border-border/50 tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">Job ID & Prompt</th>
                <th className="px-5 py-3 font-semibold">Mode</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <RefreshCw className="h-6 w-6 animate-spin text-premium mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">Loading jobs...</p>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">No jobs found.</td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.jobId} className="hover:bg-muted/10 transition-colors group">
                    <td className="px-5 py-4 align-middle">
                      <Link href={`/admin/ai-frames/${job.jobId}`} className="group/link">
                        <div className="font-mono text-[10px] text-muted-foreground mb-1 flex items-center gap-1 group-hover/link:text-premium transition-colors">
                            {job.jobId} <Eye className="h-3 w-3" />
                        </div>
                        <div className="font-medium text-foreground line-clamp-1 max-w-sm">{job.prompt}</div>
                      </Link>
                    </td>
                    <td className="px-5 py-4 align-middle">
                        <Badge variant="outline" className="capitalize text-[10px]">{job.generationMode}</Badge>
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <StatusBadge status={job.status} />
                      <div className="text-[10px] text-muted-foreground mt-1">Iter: {job.latestIterationNumber}</div>
                    </td>
                    <td className="px-5 py-4 align-middle font-mono text-[10px] text-muted-foreground">
                      {job.userId.slice(0, 8)}...
                    </td>
                    <td className="px-5 py-4 align-middle text-right space-x-1">
                      {job.status === "failed" && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRetry(job.jobId)} title="Retry Job">
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                      {job.status === "accepted" && !job.promotedFrameId && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-premium" onClick={() => handlePromote(job.jobId)} title="Promote to Public System Gallery">
                          <Crown className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteTarget(job.jobId)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {!loading && total > 0 && (
          <div className="border-t border-border/50 bg-muted/10 p-4">
            <Pagination page={page} totalPages={Math.ceil(total / LIMIT)} total={total} onPageChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Hard Delete Job"
        description="Permanently delete this AI job?"
        confirmLabel="Hard Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
