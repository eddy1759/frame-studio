"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi, SystemImageStats, OrphanedSession } from "@/lib/api/admin";
import { toast } from "sonner";
import { HardDrive, AlertCircle, Trash2, RefreshCw, Loader2, Play } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";

export default function AdminImagesPage() {
  const [stats, setStats] = useState<SystemImageStats | null>(null);
  const [orphaned, setOrphaned] = useState<OrphanedSession[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingOrphaned, setLoadingOrphaned] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  
  const [showCleanupConfirm, setShowCleanupConfirm] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const s = await adminApi.getImageStats();
      setStats(s);
    } catch {
      toast.error("Failed to fetch image stats");
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchOrphaned = async () => {
    setLoadingOrphaned(true);
    try {
      const data = await adminApi.getOrphanedImages();
      setOrphaned(data);
    } catch {
      toast.error("Failed to fetch orphaned sessions");
    } finally {
      setLoadingOrphaned(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCleanup = async () => {
    try {
      setCleaning(true);
      await adminApi.triggerImageCleanup();
      toast.success("Cleanup job triggered successfully");
      setShowCleanupConfirm(false);
      // Wait a bit before refreshing stats
      setTimeout(() => {
        fetchData();
        setOrphaned([]);
      }, 2000);
    } catch {
      toast.error("Failed to trigger cleanup");
    } finally {
      setCleaning(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1200px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-premium">Image Infrastructure</h1>
          <p className="text-sm text-muted-foreground mt-1">System-wide image statistics and maintenance tools.</p>
        </div>
        <Button variant="outline" onClick={fetchData} disabled={loadingStats}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loadingStats ? 'animate-spin' : ''}`} />
          Refresh Stats
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <HardDrive className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Storage</p>
              <h2 className="text-2xl font-bold font-mono mt-1">
                {loadingStats ? "..." : stats ? formatBytes(stats.totalSize) : "0 B"}
              </h2>
            </div>
          </div>
        </div>
        
        <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <HardDrive className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Images</p>
              <h2 className="text-2xl font-bold font-mono mt-1">
                {loadingStats ? "..." : stats ? (stats.totalImages ?? 0).toLocaleString() : "0"}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-warning/10 flex items-center justify-center">
              <RefreshCw className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Processing</p>
              <h2 className="text-2xl font-bold font-mono mt-1 text-warning">
                {loadingStats ? "..." : stats ? (stats.processingCount ?? 0).toLocaleString() : "0"}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-medium text-destructive/80 uppercase tracking-wider">Failed Pipes</p>
              <h2 className="text-2xl font-bold font-mono mt-1 text-destructive">
                {loadingStats ? "..." : stats ? (stats.failedCount ?? 0).toLocaleString() : "0"}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-xl border border-border/50 bg-card p-6 shadow-sm flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-4 border border-border">
              <Trash2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-bold text-lg">Storage Cleanup</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-6">
              Run the background job to clean up orphaned upload sessions and deleted files that are stuck in the bucket.
            </p>
            <Button className="w-full" variant="outline" onClick={() => setShowCleanupConfirm(true)}>
              <Play className="h-4 w-4 mr-2 text-premium" />
              Trigger Cleanup Job
            </Button>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card shadow-sm flex flex-col h-[500px]">
          <div className="p-4 border-b border-border/50 flex items-center justify-between bg-muted/10">
            <h3 className="font-bold">Orphaned Sessions Preview</h3>
            <Button size="sm" variant="secondary" onClick={fetchOrphaned} loading={loadingOrphaned}>
              Scan for Orphans
            </Button>
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            {!loadingOrphaned && orphaned.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <AlertCircle className="h-8 w-8 mb-2 opacity-50" />
                <p>No orphaned sessions detected recently.</p>
                <p className="text-xs mt-1">Click "Scan for Orphans" to run a query.</p>
              </div>
            ) : loadingOrphaned ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-muted-foreground border-b border-border/50">
                  <tr>
                    <th className="pb-3 font-medium">Session ID</th>
                    <th className="pb-3 font-medium">Filename</th>
                    <th className="pb-3 font-medium">Size</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Age</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {orphaned.map(o => (
                    <tr key={o.id}>
                      <td className="py-3 font-mono text-[10px] text-muted-foreground">{o.id}</td>
                      <td className="py-3 font-medium truncate max-w-[150px]">{o.filename}</td>
                      <td className="py-3 font-mono">{formatBytes(o.fileSize)}</td>
                      <td className="py-3">
                        <span className="bg-warning/20 text-warning px-1.5 py-0.5 rounded text-[10px] font-bold uppercase">{o.status}</span>
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {Math.floor((Date.now() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60))}h ago
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showCleanupConfirm}
        onOpenChange={setShowCleanupConfirm}
        title="Trigger Storage Cleanup"
        description="This will start a background worker to hard-delete abandoned upload sessions and their associated S3 objects. Proceed?"
        confirmLabel="Start Cleanup"
        onConfirm={handleCleanup}
      />
    </div>
  );
}
