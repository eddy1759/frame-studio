"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { aiFramesApi } from "@/lib/api/ai-frames";
import { toast } from "sonner";
import { Sparkles, ArrowLeft, Wand2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

export default function NewAiFramePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.error("Please enter a description for your frame.");
      return;
    }
    
    try {
      setLoading(true);
      const job = await aiFramesApi.createJob({ prompt, aspectRatio });
      toast.success("AI Generation started!");
      router.push(`/app/ai-frames/${job.jobId}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to start generation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8 max-w-2xl mx-auto w-full">
      <div className="mb-6 flex items-center gap-4 border-b border-border/40 pb-6">
        <Link href="/app/ai-frames" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted shrink-0">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-premium">
            <Sparkles className="h-6 w-6" />
            Generate Frame
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Describe what you want, and our AI will create a premium frame for you.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-xl relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-premium/10 blur-[80px] rounded-full pointer-events-none" />
        
        <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
          <div className="space-y-4">
            <Textarea 
              label="Describe your dream frame" 
              required 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)} 
              placeholder="e.g. A sleek cyberpunk frame with neon blue accents and metallic dark edges..."
              rows={4}
              className="text-base"
            />
            
            <div className="w-1/2 min-w-[150px]">
              <Select
                label="Aspect Ratio"
                options={[
                  { value: "1:1", label: "Square (1:1)" },
                  { value: "4:3", label: "Standard (4:3)" },
                  { value: "3:4", label: "Portrait (3:4)" },
                  { value: "16:9", label: "Widescreen (16:9)" },
                  { value: "9:16", label: "Vertical (9:16)" },
                ]}
                value={aspectRatio}
                onChange={e => setAspectRatio(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border/40">
            <Button type="submit" variant="premium" className="w-full text-base h-12" loading={loading} disabled={!prompt.trim()}>
              <Wand2 className="h-5 w-5 mr-2" />
              Generate with AI
            </Button>
            <p className="text-xs text-center text-muted-foreground mt-3">
              Generation usually takes 30-60 seconds.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
