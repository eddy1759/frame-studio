"use client";

import { useState, useRef } from "react";
import { Upload, X, ImageIcon, Loader2, LayoutGrid } from "lucide-react";
import { imagesApi } from "@/lib/api/images";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { mapUploadError } from "@/lib/api/error-handler";

export function UploadDropzone({ 
  onClose, 
  onSuccess, 
  albumShortCode,
  frameId
}: { 
  onClose: () => void; 
  onSuccess?: (imageId: string) => void;
  albumShortCode?: string;
  frameId?: string;
}) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) validateAndSetFile(e.dataTransfer.files[0]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) validateAndSetFile(e.target.files[0]);
  };

  const validateAndSetFile = (f: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/heic", "image/heif"];
    if (!validTypes.includes(f.type)) {
      toast.error("Unsupported file format. Please upload JPEG, PNG, HEIC, or HEIF.");
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      toast.error("File is too large. Maximum size is 50MB.");
      return;
    }
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    try {
      setUploading(true);
      setProgress(10);
      
      const { presignedUrl, imageId } = await imagesApi.requestUploadUrl({
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        albumShortCode,
        frameId,
      });

      setProgress(40);

      const uploadRes = await fetch(presignedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!uploadRes.ok) throw new Error("Failed to upload file to storage bucket");

      setProgress(80);

      await imagesApi.completeUpload(imageId, {
        title: file.name.split('.')[0] || "Untitled image",
      });

      setProgress(100);
      toast.success("Image uploaded successfully");
      
      setTimeout(() => {
        if (onSuccess) onSuccess(imageId);
        else router.push(`/app/library/${imageId}${frameId ? `?frameId=${frameId}` : ""}`);
        onClose();
      }, 500);
      
    } catch (error: any) {
      const message = mapUploadError(error.message || "Failed to upload image", albumShortCode);
      toast.error(message);
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <Dialog open={true} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader onClose={!uploading ? onClose : undefined}>
          <DialogTitle>Upload Image</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {albumShortCode && (
            <div className="mb-6 p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <LayoutGrid className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-primary">Album Contribution</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your upload will automatically use this album's frame. Once the render is ready, it will appear in the collection.
                </p>
              </div>
            </div>
          )}
          {!file ? (
            <div 
              className={`relative flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl transition-all duration-200 ${
                dragActive ? "border-primary bg-primary/10 glow-primary scale-[1.02]" : "border-border/60 hover:border-primary/50 hover:bg-muted/30"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input 
                ref={inputRef}
                type="file" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                accept="image/jpeg,image/png,image/heic,image/heif"
                onChange={handleChange}
              />
              <div className="rounded-full bg-primary/10 p-5 mb-4 shadow-inner">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <p className="text-base font-medium">Drag & drop your image here</p>
              <p className="text-sm text-muted-foreground mt-2 text-center">
                Supports JPEG, PNG, HEIC up to 50MB
              </p>
              <Button variant="secondary" className="mt-6 pointer-events-none">
                Browse Files
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-4 p-4 border border-border/50 rounded-xl bg-card shadow-sm">
                <div className="h-14 w-14 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/40">
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
                {!uploading && (
                  <button onClick={() => setFile(null)} className="p-2 hover:bg-destructive/10 rounded-md text-muted-foreground hover:text-destructive transition-colors">
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>

              {uploading ? (
                <div className="space-y-3 bg-muted/20 p-4 rounded-xl border border-border/30">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-primary" /> Uploading securely...</span>
                    <span className="text-primary">{progress}%</span>
                  </div>
                  <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden shadow-inner">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-violet-500 transition-all duration-300 ease-out" 
                      style={{ width: `${progress}%` }} 
                    />
                  </div>
                </div>
              ) : (
                <Button onClick={handleUpload} className="w-full text-base h-11">
                  <Upload className="h-5 w-5 mr-2" />
                  Start Upload
                </Button>
              )}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
