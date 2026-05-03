"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { 
  AiFrameIteration, 
  AiFrameJobStatusResponse, 
  AiFrameJobResultResponse,
  aiFramesApi 
} from "@/lib/api/ai-frames";
import { toast } from "sonner";
import { ArrowLeft, RefreshCw, CheckCircle2, Loader2, Sparkles, AlertCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function AiJobDetailPage({ params }: { params: Promise<{ jobId: string }> }) {
  const resolvedParams = use(params);
  const { jobId } = resolvedParams;
  
  const router = useRouter();
  const [job, setJob] = useState<AiFrameJobStatusResponse | null>(null);
  const [iterations, setIterations] = useState<AiFrameIteration[]>([]);
  const [result, setResult] = useState<AiFrameJobResultResponse | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fetchJobData = useCallback(async () => {
    try {
      const [statusRes, iterationsRes] = await Promise.all([
        aiFramesApi.getStatus(jobId).catch(() => null),
        aiFramesApi.getIterations(jobId).catch(() => [])
      ]);
      
      if (!statusRes) {
        toast.error("Job not found");
        router.push("/app/ai-frames");
        return;
      }
      
      setJob(statusRes);
      setIterations(iterationsRes.sort((a,b) => b.iterationNumber - a.iterationNumber));

      if (["completed", "accepted"].includes(statusRes.status)) {
        const resultRes = await aiFramesApi.getResult(jobId).catch(() => null);
        setResult(resultRes);
      }
      
      const isProcessing = ["queued", "processing"].includes(statusRes.status);
      if (isProcessing && !polling) setPolling(true);
      else if (!isProcessing && polling) setPolling(false);
      
    } catch {
      toast.error("Failed to fetch job");
    } finally {
      setLoading(false);
    }
  }, [jobId, polling, router]);

  useEffect(() => {
    fetchJobData();
  }, [fetchJobData]);

  useEffect(() => {
    if (!polling) return;
    const interval = setInterval(fetchJobData, 4000);
    return () => clearInterval(interval);
  }, [polling, fetchJobData]);

  const handleRegenerate = async () => {
    if (!feedback.trim()) {
      toast.error("Please provide feedback");
      return;
    }
    try {
      setSubmitting(true);
      await aiFramesApi.regenerate(jobId, feedback);
      toast.success("Generation started with new feedback");
      setFeedback("");
      setPolling(true);
      fetchJobData();
    } catch (e: any) {
      toast.error(e.message || "Failed to start generation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (iterationId: string) => {
    try {
      setSubmitting(true);
      await aiFramesApi.accept(jobId, iterationId);
      toast.success("Frame accepted successfully!");
      fetchJobData();
    } catch (e: any) {
      toast.error(e.message || "Failed to accept frame");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    try {
      await aiFramesApi.cancel(jobId);
      toast.success("Job cancelled");
      fetchJobData();
    } catch {
      toast.error("Failed to cancel job");
    }
  };

  const handleDelete = async () => {
    try {
      await aiFramesApi.delete(jobId);
      toast.success("Job deleted");
      router.push("/app/ai-frames");
    } catch {
      toast.error("Failed to delete job");
    }
  };

  if (loading) return <div className="p-8 flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!job) return null;

  const isProcessing = ["queued", "processing"].includes(job.status);
  const isScene = job.generationMode === "scene";

  return (
    <div className="flex h-[calc(100vh-64px)] md:h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/50 bg-card px-4 shadow-sm z-10">
        <div className="flex items-center gap-4">
          <Link href="/app/ai-frames" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="h-5 w-px bg-border/50" />
          <h2 className="text-sm font-semibold tracking-tight truncate max-w-[200px] sm:max-w-xs">{job.prompt}</h2>
          
          <div className="ml-2 flex gap-2">
            {isProcessing ? (
              <Badge variant="processing" dot className="capitalize">{job.status}</Badge>
            ) : job.status === "completed" ? (
              <Badge variant="success" dot>Ready to Review</Badge>
            ) : job.status === "failed" ? (
              <Badge variant="destructive" dot>Failed</Badge>
            ) : (
              <Badge variant="default" className="capitalize">{job.status}</Badge>
            )}
            {isScene && <Badge variant="outline">Scene</Badge>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isProcessing && (
            <Button variant="outline" size="sm" onClick={handleCancel}>Cancel Job</Button>
          )}
          {!isProcessing && (
            <Button variant="destructive" size="icon" onClick={() => setShowDeleteConfirm(true)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
        {/* Left: Latest Result Preview */}
        <div className="relative flex-1 pattern-dots flex items-center justify-center p-6 sm:p-12 border-b md:border-b-0 border-border/50 bg-background/50">
          {(result?.frame.thumbnailUrl || (iterations.length > 0 && iterations[0].thumbnailUrl)) ? (
            <img 
              src={result?.frame.thumbnailUrl || iterations[0].thumbnailUrl!} 
              alt="Latest attempt" 
              className={`max-h-[70vh] md:max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl transition-all duration-500 ${isProcessing ? 'opacity-50 grayscale blur-sm' : ''}`}
            />
          ) : (
             <div className="flex flex-col items-center justify-center text-center p-10 bg-card/50 border border-dashed border-border/50 rounded-2xl max-w-sm mx-auto shadow-sm">
               <div className={`flex h-20 w-20 items-center justify-center rounded-full mb-6 ${isProcessing ? 'bg-primary/20 text-primary glow-primary' : 'bg-muted/50 text-muted-foreground'}`}>
                 <Sparkles className={`h-10 w-10 ${isProcessing ? 'animate-pulse' : ''}`} />
               </div>
               <h3 className="text-lg font-semibold mb-2">{isProcessing ? "Generating Magic..." : "No result available"}</h3>
               <p className="text-muted-foreground text-sm">
                 {isProcessing 
                   ? "The AI is working on your frame. It may take a minute or two. You can close this page and come back later."
                   : "Something went wrong with this generation."}
               </p>
             </div>
          )}
          
          {isProcessing && iterations.length > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/30 backdrop-blur-[2px]">
              <div className="flex flex-col items-center bg-card/80 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-border/50">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <p className="font-semibold">Refining generation...</p>
                <p className="text-xs text-muted-foreground mt-1">Creating iteration #{iterations.length + 1}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Iteration Timeline & Controls */}
        <div className="w-full md:w-[400px] shrink-0 bg-card/50 backdrop-blur-sm border-l border-border/50 flex flex-col">
          <div className="p-5 border-b border-border/50 bg-card shadow-sm z-10">
            <h3 className="text-sm font-semibold tracking-tight mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> History & Refinement
            </h3>
            
            {job.status === "completed" && (
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded-xl border border-border/50 shadow-inner">
                  <Textarea 
                    label="Not quite right? Adjust prompt:"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="E.g., Make the borders wider, use more gold accents..."
                    rows={3}
                  />
                  <div className="flex gap-2 mt-4">
                    <Button 
                      variant="secondary"
                      onClick={handleRegenerate}
                      disabled={submitting || !feedback.trim()}
                      loading={submitting}
                      className="flex-1"
                    >
                      <RefreshCw className="h-4 w-4 mr-2"/> Regenerate
                    </Button>
                    <Button 
                      onClick={() => handleAccept(iterations[0].id)}
                      disabled={submitting}
                      loading={submitting}
                      className="flex-1"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2"/> Accept
                    </Button>
                  </div>
                </div>
              </div>
            )}
            
            {job.status === "accepted" && (
              <div className="p-4 bg-success/10 rounded-xl border border-success/20 text-success flex items-center gap-3 shadow-sm">
                <div className="h-8 w-8 rounded-full bg-success/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Job Complete!</p>
                  <p className="text-xs opacity-90 mt-0.5">
                    {isScene ? "Scene frame is being finalized by staff." : "Frame has been added to your library."}
                  </p>
                </div>
              </div>
            )}
          </div>
          
          {/* Timeline View */}
          <div className="flex-1 overflow-y-auto p-5">
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[1.4rem] before:w-px before:bg-gradient-to-b before:from-border before:to-transparent">
              {iterations.map((iteration) => (
                <div key={iteration.id} className="relative flex items-start gap-4">
                  <div className="flex items-center justify-center w-11 h-11 rounded-full border-[3px] border-card bg-muted shadow-sm shrink-0 z-10 font-mono text-sm font-bold text-foreground">
                    {iteration.iterationNumber}
                  </div>
                  
                  <div className="flex-1 pt-1 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        iteration.status === "completed" ? "bg-success/20 text-success" :
                        iteration.status === "failed" ? "bg-destructive/20 text-destructive" :
                        iteration.status === "cleaned" ? "bg-muted text-muted-foreground" :
                        "bg-primary/20 text-primary"
                      }`}>
                        {iteration.status}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {new Date(iteration.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    
                    {iteration.thumbnailUrl && (
                      <div className="aspect-video w-full rounded-lg bg-card border border-border/50 overflow-hidden shadow-sm">
                         <img src={iteration.thumbnailUrl} alt={`Iteration ${iteration.iterationNumber}`} className="object-cover w-full h-full" />
                      </div>
                    )}
                    
                    {iteration.feedback && (
                      <div className="bg-muted/40 p-3 rounded-lg text-xs text-foreground border border-border/40 shadow-inner">
                        <span className="font-bold text-muted-foreground block mb-1 uppercase tracking-wider text-[10px]">Feedback</span>
                        <p className="italic">"{iteration.feedback}"</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete AI Job"
        description="Are you sure you want to permanently delete this AI generation job?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
