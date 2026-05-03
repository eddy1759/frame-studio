"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/api/admin";
import { toast } from "sonner";
import { Sparkles, ArrowLeft, Wand2, Layout } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

export default function AdminNewSceneFramePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [styleHint, setStyleHint] = useState("");
  const [colorHint, setColorHint] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.error("Please enter a description for your scene.");
      return;
    }
    
    try {
      setLoading(true);
      const job = await adminApi.generateSceneAiJob({ prompt, aspectRatio, styleHint, colorHint });
      toast.success("Scene AI Generation started!");
      router.push(`/admin/ai-frames/${job.jobId}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to start generation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8 max-w-2xl mx-auto w-full">
      <div className="mb-6 flex items-center gap-4 border-b border-border/40 pb-6">
        <Link href="/admin/ai-frames" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted shrink-0">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-premium">
            <Sparkles className="h-6 w-6" />
            Admin: Generate Photorealistic Scene
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Create a photorealistic environment where photos can be placed with perspective.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-premium/10 blur-[80px] rounded-full pointer-events-none" />
        
        <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
          <div className="p-4 rounded-xl bg-premium/5 border border-premium/20 flex gap-3 text-sm text-premium mb-2">
            <Layout className="h-5 w-5 shrink-0" />
            <p>
              <strong>Scene Mode:</strong> This will generate a full environment (e.g., a photo frame on a wooden desk, a billboard on a street). 
              After generation, you will need to annotate the placement corners.
            </p>
          </div>

          <div className="space-y-4">
            <Textarea 
              label="Describe the scene" 
              required 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)} 
              placeholder="e.g. A realistic wooden picture frame sitting on a marble coffee table in a sunlit modern living room, soft bokeh background..."
              rows={4}
              className="text-base"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Aspect Ratio"
                options={[
                  { value: "16:9", label: "Widescreen (16:9)" },
                  { value: "4:3", label: "Standard (4:3)" },
                  { value: "1:1", label: "Square (1:1)" },
                  { value: "3:4", label: "Portrait (3:4)" },
                  { value: "9:16", label: "Vertical (9:16)" },
                ]}
                value={aspectRatio}
                onChange={e => setAspectRatio(e.target.value)}
              />
              <div className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium">Style Hint (Optional)</label>
                    <input 
                      className="flex h-9 w-full rounded-lg border border-border/60 bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={styleHint}
                      onChange={e => setStyleHint(e.target.value)}
                      placeholder="e.g. Cinematic, Minimalist..."
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium">Color Hint (Optional)</label>
                    <input 
                      className="flex h-9 w-full rounded-lg border border-border/60 bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={colorHint}
                      onChange={e => setColorHint(e.target.value)}
                      placeholder="e.g. Warm amber, Cool blue..."
                    />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border/40">
            <Button type="submit" variant="premium" className="w-full text-base h-12" loading={loading} disabled={!prompt.trim()}>
              <Wand2 className="h-5 w-5 mr-2" />
              Generate Scene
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
