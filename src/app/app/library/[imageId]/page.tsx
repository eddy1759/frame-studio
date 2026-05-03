"use client";

import { useEffect, useState, useCallback, use, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ImageRecord, imagesApi } from "@/lib/api/images";
import { framesApi, Frame } from "@/lib/api/frames";
import { toast } from "sonner";
import { ArrowLeft, Save, RefreshCw, Layers, LayoutTemplate, Settings2, ZoomIn, ZoomOut, RotateCw, Trash2, Eye, Type, Loader2 } from "lucide-react";
import Link from "next/link";
import { FramePickerDialog } from "@/components/frames/FramePickerDialog";
import { PersonalizeFrameDialog } from "@/components/frames/PersonalizeFrameDialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ImageEditorPage({ params }: { params: Promise<{ imageId: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 flex items-center justify-center min-h-screen"><RefreshCw className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ImageEditorContent params={params} />
    </Suspense>
  );
}

function ImageEditorContent({ params }: { params: Promise<{ imageId: string }> }) {
  const resolvedParams = use(params);
  const { imageId } = resolvedParams;
  
  const router = useRouter();
  const [image, setImage] = useState<ImageRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [polling, setPolling] = useState(false);
  
  const [showFramePicker, setShowFramePicker] = useState(false);
  const [showPersonalizeModal, setShowPersonalizeModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Staged Edits
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pendingFrameId, setPendingFrameId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [frameOverlayUrl, setFrameOverlayUrl] = useState<string | null>(null);
  const [frameOverlayLoading, setFrameOverlayLoading] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [frameMetadata, setFrameMetadata] = useState<any>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const searchParams = useSearchParams();
  const urlFrameId = searchParams.get("frameId");
  const [urlFrameApplied, setUrlFrameApplied] = useState(false);

  const fetchImage = useCallback(async () => {
    try {
      const data = await imagesApi.getById(imageId);
      setImage(data);
      
      if (!hasChanges) {
        setTitle(data.title || "");
        setDescription(data.description || "");
        
        // Use frameId from URL if present and we haven't applied it yet
        if (urlFrameId && !urlFrameApplied && urlFrameId !== data.frameId) {
          setPendingFrameId(urlFrameId);
          setUrlFrameApplied(true);
          setHasChanges(true);
        } else {
          setPendingFrameId(data.pendingFrameId || data.frameId);
        }
        
        const tx = data.pendingRenderTransform || data.renderTransform || {};
        setZoom(tx.zoom || 1);
        setRotation(tx.rotation || 0);
        setOffsetX(tx.offsetX || 0);
        setOffsetY(tx.offsetY || 0);
      }
      
      const isProcessing = ["pending", "uploaded", "processing"].includes(data.processingStatus);
      const isRenderPending = ["pending_reprocess", "processing"].includes(data.frameRenderStatus);
      const shouldPoll = isProcessing || isRenderPending;
      if (shouldPoll && !polling) setPolling(true);
      else if (!shouldPoll && polling) setPolling(false);
      
    } catch {
      toast.error("Failed to load image");
      router.push("/app/library");
    } finally {
      setLoading(false);
    }
  }, [imageId, hasChanges, polling, router]);

  useEffect(() => {
    fetchImage();
  }, [fetchImage]);

  useEffect(() => {
    if (!polling) return;
    const interval = setInterval(fetchImage, 3000);
    return () => clearInterval(interval);
  }, [polling, fetchImage]);

  useEffect(() => {
    if (!pendingFrameId) {
      setFrameOverlayUrl(null);
      setFrameMetadata(null);
      return;
    }
    
    let isMounted = true;
    setFrameOverlayLoading(true);
    
    framesApi.getById(pendingFrameId)
      .then(f => {
        if (isMounted) setFrameMetadata(f);
      })
      .catch(() => {
        if (isMounted) setFrameMetadata(null);
      });

    framesApi.getEditorPreview(pendingFrameId)
      .then(res => {
        if (isMounted) {
          const url = typeof res === 'string' ? res : res?.url;
          if (url) {
            setFrameOverlayUrl(url);
          } else {
            // Fallback: try to get frame details for thumbnail
            framesApi.getById(pendingFrameId).then(f => {
              if (isMounted) setFrameOverlayUrl(f.thumbnailUrl);
            });
          }
          setFrameOverlayLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          // Fallback on error
          framesApi.getById(pendingFrameId).then(f => {
            if (isMounted) {
              setFrameOverlayUrl(f.thumbnailUrl);
              setFrameOverlayLoading(false);
            }
          }).catch(() => {
            if (isMounted) {
              setFrameOverlayUrl(null);
              setFrameOverlayLoading(false);
            }
          });
        }
      });
      
    return () => { isMounted = false; };
  }, [pendingFrameId]);

  useEffect(() => {
    if (!image) return;
    const dbTransform = image.pendingRenderTransform || image.renderTransform || {};
    const isChanged = 
      title !== (image.title || "") || 
      description !== (image.description || "") ||
      pendingFrameId !== (image.pendingFrameId || image.frameId) ||
      zoom !== (dbTransform.zoom || 1) ||
      rotation !== (dbTransform.rotation || 0) ||
      offsetX !== (dbTransform.offsetX || 0) ||
      offsetY !== (dbTransform.offsetY || 0);
    setHasChanges(isChanged);
  }, [title, description, pendingFrameId, zoom, rotation, offsetX, offsetY, image]);

  const handleSave = async () => {
    if (!image) return;
    try {
      setSaving(true);
      await imagesApi.update(image.id, {
        title, description, frameId: pendingFrameId,
        transform: { version: 1, zoom, rotation, offsetX, offsetY }
      });
      toast.success("Changes staged. Click Reprocess to apply them.");
      setHasChanges(false);
      fetchImage();
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleReprocess = async () => {
    if (!image) return;
    try {
      setReprocessing(true);
      if (hasChanges) {
        await imagesApi.update(image.id, {
          title, description, frameId: pendingFrameId,
          transform: { version: 1, zoom, rotation, offsetX, offsetY }
        });
        setHasChanges(false);
      }
      await imagesApi.reprocess(image.id, { expectedActiveRenderRevision: image.activeRenderRevision });
      toast.success("Reprocessing started");
      setPolling(true);
      fetchImage();
    } catch {
      toast.error("Failed to start reprocessing");
    } finally {
      setReprocessing(false);
    }
  };

  const handlePersonalized = (newFrame: Frame) => {
    setPendingFrameId(newFrame.id);
    setFrameMetadata(newFrame);
    setHasChanges(true);
  };

  const handleDelete = async () => {
    if (!image) return;
    try {
      await imagesApi.delete(image.id);
      toast.success("Image deleted");
      router.push("/app/library");
    } catch {
      toast.error("Failed to delete image");
    }
  };

  const handleResetTransform = () => {
    setZoom(1); setRotation(0); setOffsetX(0); setOffsetY(0);
  };

  const resolvePreviewTransform = () => {
    if (!image || !frameMetadata?.metadata?.imagePlacement) return null;

    const placement = frameMetadata.metadata.imagePlacement;
    const transform = { zoom, rotation, offsetX, offsetY };
    
    // We don't have absolute pixel dimensions here because it's responsive,
    // so we work with ratios and percentages.
    
    const sourceWidth = image.variants?.original?.width || image.width || 1000;
    const sourceHeight = image.variants?.original?.height || image.height || 1000;
    
    // Use a virtual pixel space (1000 units wide) for consistent math with backend
    const VIRTUAL_FRAME_SIZE = 1000;
    const fSourceWidth = sourceWidth;
    const fSourceHeight = sourceHeight;
    const fWindowWidth = placement.window.width * VIRTUAL_FRAME_SIZE;
    const fWindowHeight = placement.window.height * VIRTUAL_FRAME_SIZE;

    const theta = (transform.rotation * Math.PI) / 180;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);
    
    const unitRotatedWidth = Math.abs(fSourceWidth * cosTheta) + Math.abs(fSourceHeight * sinTheta);
    const unitRotatedHeight = Math.abs(fSourceWidth * sinTheta) + Math.abs(fSourceHeight * cosTheta);
    
    const baseScale = Math.max(
      fWindowWidth / Math.max(1, unitRotatedWidth),
      fWindowHeight / Math.max(1, unitRotatedHeight)
    );
    
    const finalScale = baseScale * transform.zoom;
    
    const rotatedWidth = Math.abs((fSourceWidth * finalScale) * cosTheta) + Math.abs((fSourceHeight * finalScale) * sinTheta);
    const rotatedHeight = Math.abs((fSourceWidth * finalScale) * sinTheta) + Math.abs((fSourceHeight * finalScale) * cosTheta);
    
    const maxTx = Math.max(0, (rotatedWidth - fWindowWidth) / 2);
    const maxTy = Math.max(0, (rotatedHeight - fWindowHeight) / 2);
    
    const tx = transform.offsetX * maxTx;
    const ty = transform.offsetY * maxTy;

    // The image will be centered in the window. 
    // Its base width in CSS will be 100% of the window.
    // We need to scale it to its actual scaled size.
    const cssScale = (fSourceWidth * finalScale) / fWindowWidth;

    return {
      scale: cssScale, 
      tx: (tx / fWindowWidth) * 100, 
      ty: (ty / (fWindowWidth / (sourceWidth / sourceHeight))) * 100,
      rotation: transform.rotation,
      aspectRatio: sourceWidth / sourceHeight,
      frameAspectRatio: frameMetadata.width / frameMetadata.height
    };
  };

  const previewTx = resolvePreviewTransform();

  if (loading) return <div className="p-8 flex items-center justify-center min-h-screen"><RefreshCw className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!image) return null;

  const needsReprocess = image.frameRenderStatus === "pending_reprocess" || !!image.pendingFrameId;
  const isProcessing = ["pending", "uploaded", "processing"].includes(image.processingStatus);
  const isSceneFrame = frameMetadata?.metadata?.renderMode === "scene";

  return (
    <div className="flex h-[calc(100vh-64px)] md:h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/50 bg-card px-4 shadow-sm z-10">
        <div className="flex items-center gap-4">
          <Link href="/app/library" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="h-5 w-px bg-border/50" />
          <h2 className="text-sm font-semibold tracking-tight truncate max-w-[150px] sm:max-w-xs">{title || "Untitled Image"}</h2>
          
          {(needsReprocess || hasChanges) && !isProcessing && (
            <span className="ml-2 rounded-full bg-warning/15 px-2.5 py-0.5 text-[10px] font-bold text-warning border border-warning/20">
              STAGED EDITS
            </span>
          )}
          {(isProcessing || image.frameRenderStatus === "processing") && (
            <span className="ml-2 flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
              <RefreshCw className="h-3 w-3 animate-spin" />
              PROCESSING
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Button variant="destructive" size="icon" onClick={() => setShowDeleteConfirm(true)} className="hidden sm:flex">
            <Trash2 className="h-4 w-4" />
          </Button>

          <div className="h-5 w-px bg-border/50 hidden sm:block" />

          <Button 
            variant="secondary" 
            onClick={handleSave}
            disabled={!hasChanges || saving}
            loading={saving}
            className="hidden sm:flex"
          >
            <Save className="h-4 w-4" /> Stage Edits
          </Button>
          
          <Button 
            onClick={handleReprocess}
            disabled={isProcessing || (!needsReprocess && !hasChanges && image.frameRenderStatus !== "pending_reprocess")}
            loading={reprocessing}
          >
            <Layers className="h-4 w-4" />
            <span className="hidden sm:inline">Reprocess</span>
          </Button>

          {image.frameRenderStatus === "ready" && image.finalRender && !hasChanges && !isProcessing && (
            <Button 
              variant="outline"
              onClick={() => window.open(image.finalRender?.cdnUrl, '_blank')}
              className="hidden md:flex border-premium text-premium hover:bg-premium/10"
            >
              <Eye className="h-4 w-4" />
              View Final Render
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
        {/* Left: Preview Canvas */}
        <div className="relative flex-1 pattern-checker flex items-center justify-center p-4 sm:p-8 overflow-hidden border-b md:border-b-0 border-border/50 bg-background/50">
           <div 
             className="relative w-full max-w-4xl flex items-center justify-center @container"
             style={{ aspectRatio: previewTx?.frameAspectRatio || frameMetadata?.aspectRatio || image.aspectRatio || 1 }}
           >
             {/* Scene Frame Fallback (Static Preview) */}
             {isSceneFrame ? (
               <div className="relative w-full h-full flex flex-col items-center justify-center">
                 {frameOverlayUrl ? (
                   <div className="relative group">
                     <img 
                       src={frameOverlayUrl} 
                       alt="Scene Preview" 
                       className={cn(
                        "max-h-[70vh] md:max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl transition-opacity duration-300",
                        isProcessing && "opacity-50 grayscale blur-sm"
                       )}
                     />
                     <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg pointer-events-none">
                        <div className="bg-card/90 backdrop-blur px-4 py-2 rounded-full border border-border/50 text-[11px] font-bold text-foreground shadow-xl flex items-center gap-2">
                          <Eye className="h-3.5 w-3.5" /> High-Quality Scene Preview
                        </div>
                     </div>
                   </div>
                 ) : (
                    <div className="flex h-64 w-64 items-center justify-center bg-card rounded-xl border border-dashed border-border/50">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                 )}
                 
                 <div className="mt-6 p-4 rounded-xl bg-card/80 backdrop-blur-md border border-premium/20 shadow-xl max-w-md text-center">
                    <p className="text-xs font-bold text-premium uppercase tracking-widest mb-1">Photorealistic Scene</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Transform controls are disabled for scene frames. 
                      Your photo will be placed with perfect perspective by our AI renderer during reprocessing.
                    </p>
                 </div>
               </div>
             ) : (
               /* Standard Overlay Preview */
               pendingFrameId && frameMetadata?.metadata?.imagePlacement ? (
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative w-full h-full">
                      {/* The Frame Window Container */}
                      <div 
                        className="absolute overflow-hidden bg-muted/20"
                        style={{
                          left: `${frameMetadata.metadata.imagePlacement.window.x * 100}%`,
                          top: `${frameMetadata.metadata.imagePlacement.window.y * 100}%`,
                          width: `${frameMetadata.metadata.imagePlacement.window.width * 100}%`,
                          height: `${frameMetadata.metadata.imagePlacement.window.height * 100}%`,
                        }}
                      >
                        {previewTx ? (
                          <div 
                            className="absolute inset-0 flex items-center justify-center will-change-transform"
                            style={{
                              transform: `translateX(${previewTx.tx}%) translateY(${previewTx.ty}%) rotate(${previewTx.rotation}deg) scale(${previewTx.scale})`,
                            }}
                          >
                            <img 
                              src={image.variants?.original?.cdnUrl || image.variants?.large?.cdnUrl} 
                              alt="Preview" 
                              className={cn(
                                "max-w-none w-full h-auto transition-opacity duration-300",
                                isProcessing && "opacity-50 grayscale blur-sm"
                              )}
                              style={{ aspectRatio: previewTx.aspectRatio }}
                              crossOrigin="anonymous"
                            />
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      {/* Frame Overlay (Always on top) */}
                      {frameOverlayUrl && (
                          <img 
                            src={frameOverlayUrl} 
                            alt="Frame Overlay" 
                            className={cn(
                              "absolute inset-0 w-full h-full object-contain drop-shadow-2xl transition-opacity duration-300 z-10",
                              frameOverlayLoading ? "opacity-0" : "opacity-100"
                            )}
                          />
                        )}

                        {/* Title Rendering */}
                        {frameMetadata?.metadata?.titleConfig && (
                          <div 
                            className="absolute pointer-events-none select-none overflow-hidden flex z-20"
                            style={{
                              left: `${frameMetadata.metadata.titleConfig.position.x * 100}%`,
                              top: `${frameMetadata.metadata.titleConfig.position.y * 100}%`,
                              width: `${frameMetadata.metadata.titleConfig.position.width * 100}%`,
                              height: `${frameMetadata.metadata.titleConfig.position.height * 100}%`,
                              justifyContent: frameMetadata.metadata.titleConfig.align === 'center' ? 'center' : frameMetadata.metadata.titleConfig.align === 'right' ? 'flex-end' : 'flex-start',
                              alignItems: 'center',
                              color: frameMetadata.metadata.titleConfig.color,
                              fontFamily: frameMetadata.metadata.titleConfig.fontFamily,
                              fontWeight: frameMetadata.metadata.titleConfig.fontWeight,
                              fontSize: `${frameMetadata.metadata.titleConfig.fontSizeRatio * 100}cqw`,
                              textAlign: frameMetadata.metadata.titleConfig.align,
                            }}
                          >
                            {frameMetadata.metadata.personalization?.customTitle || frameMetadata.metadata.titleConfig.text}
                          </div>
                        )}
                      </div>
                  </div>
               ) : (
                 /* Simple Preview when no frame or metadata */
                 <div className="relative flex items-center justify-center">
                   <div 
                     className="relative shadow-xl transition-transform duration-300 ease-out will-change-transform z-0" 
                     style={{ transform: `scale(${zoom}) rotate(${rotation}deg) translateX(${offsetX * 100}%) translateY(${offsetY * 100}%)` }}
                   >
                      {image.variants?.original?.cdnUrl ? (
                        <img 
                          src={image.variants.original.cdnUrl} 
                          alt="Preview" 
                          className={cn(
                            "max-h-[60vh] md:max-h-[75vh] max-w-full object-contain rounded-md",
                            isProcessing && "opacity-50 grayscale blur-sm"
                          )}
                          crossOrigin="anonymous"
                        />
                      ) : (image.variants?.large?.cdnUrl || image.variants?.medium?.cdnUrl) ? (
                        <img 
                          src={image.variants.large?.cdnUrl || image.variants.medium.cdnUrl} 
                          alt="Preview" 
                          className={cn(
                            "max-h-[60vh] md:max-h-[75vh] max-w-full object-contain rounded-md",
                            isProcessing && "opacity-50 grayscale blur-sm"
                          )}
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <div className="flex h-64 w-64 items-center justify-center bg-card rounded-xl border border-dashed border-border/50">
                          <span className="text-muted-foreground text-sm font-medium">No preview available</span>
                        </div>
                      )}
                   </div>
                   {frameOverlayUrl && (
                      <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
                        <img 
                          src={frameOverlayUrl} 
                          alt="Frame Overlay" 
                          className={cn(
                            "max-h-[60vh] md:max-h-[75vh] max-w-full object-contain drop-shadow-2xl transition-opacity duration-300",
                            frameOverlayLoading ? "opacity-0" : "opacity-100"
                          )}
                        />
                      </div>
                   )}
                 </div>
               )
             )}

             {isProcessing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/30 backdrop-blur-[2px] rounded-md z-20">
                  <RefreshCw className="h-10 w-10 animate-spin text-primary drop-shadow-md" />
                </div>
             )}
           </div>

           <div className="absolute bottom-5 left-5 bg-card/80 backdrop-blur-md text-[10px] font-mono px-2.5 py-1.5 border border-border/50 rounded-lg text-muted-foreground shadow-sm">
             Rev: {image.activeRenderRevision}
           </div>
        </div>

        {/* Right: Controls Sidebar */}
        <div className="w-full md:w-[340px] shrink-0 bg-card/50 backdrop-blur-sm border-l border-border/50 flex flex-col overflow-y-auto">
          <div className="p-5 space-y-8">
            
            {/* Properties */}
            <div className="space-y-4">
              <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                <Settings2 className="h-3.5 w-3.5" /> Properties
              </h3>
              <div className="space-y-3">
                <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} />
                <Textarea label="Description" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
              </div>
            </div>

            <div className="h-px bg-border/40" />

            {/* Frame Selection */}
            <div className="space-y-4">
              <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                <LayoutTemplate className="h-3.5 w-3.5" /> Frame
              </h3>
              
              <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm flex flex-col items-center justify-center gap-3 text-center">
                {pendingFrameId ? (
                   <div className="w-full">
                     <div className="flex items-center justify-between mb-2">
                       <p className="text-[11px] font-bold text-primary uppercase tracking-wider">Frame Staged</p>
                       {frameMetadata?.metadata?.titleConfig && (
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           className="h-6 text-[10px] px-2"
                           onClick={() => setShowPersonalizeModal(true)}
                         >
                           <Type className="h-3 w-3 mr-1" /> Personalize
                         </Button>
                       )}
                     </div>
                     <p className="text-xs text-muted-foreground font-mono truncate bg-muted/30 px-2 py-1 rounded border border-border/30 mb-3">{frameMetadata?.name || pendingFrameId}</p>
                     <div className="flex gap-2">
                       <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => setShowFramePicker(true)}>Change</Button>
                       <Button variant="destructive" size="sm" className="flex-1 text-xs" onClick={() => setPendingFrameId(null)}>Remove</Button>
                     </div>
                   </div>
                ) : (
                  <>
                     <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-1">
                       <LayoutTemplate className="h-6 w-6 text-primary" />
                     </div>
                     <p className="text-sm font-medium">No frame applied</p>
                     <p className="text-xs text-muted-foreground mb-2">Select a frame to enhance your image.</p>
                     <Button variant="secondary" size="sm" onClick={() => setShowFramePicker(true)}>
                       Browse Frames
                     </Button>
                  </>
                )}
              </div>
            </div>

            {/* Transform Controls */}
            {pendingFrameId && (
              <>
                <div className="h-px bg-border/40" />
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5" /> Adjustments
                    </h3>
                    {(zoom !== 1 || rotation !== 0 || offsetX !== 0 || offsetY !== 0) && (
                      <button onClick={handleResetTransform} className="text-[10px] font-medium text-primary hover:underline">Reset</button>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <label className="text-muted-foreground flex items-center gap-1.5 font-medium"><ZoomIn className="h-3.5 w-3.5"/> Zoom</label>
                        <span className="font-mono text-foreground bg-muted/40 px-1.5 py-0.5 rounded">{zoom.toFixed(2)}x</span>
                      </div>
                      <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={e => setZoom(parseFloat(e.target.value))} className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <label className="text-muted-foreground flex items-center gap-1.5 font-medium"><RotateCw className="h-3.5 w-3.5"/> Rotation</label>
                        <span className="font-mono text-foreground bg-muted/40 px-1.5 py-0.5 rounded">{rotation}°</span>
                      </div>
                      <input type="range" min="-180" max="180" step="1" value={rotation} onChange={e => setRotation(parseInt(e.target.value))} className="w-full accent-primary h-1.5 bg-muted rounded-lg appearance-none cursor-pointer" />
                    </div>

                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px]">
                          <label className="text-muted-foreground font-bold uppercase tracking-wider">X Offset</label>
                          <span className="font-mono text-foreground bg-muted/40 px-1.5 py-0.5 rounded">{(offsetX * 100).toFixed(0)}%</span>
                        </div>
                        <input type="range" min="-1" max="1" step="0.01" value={offsetX} onChange={e => setOffsetX(parseFloat(e.target.value))} className="w-full accent-primary h-1 bg-muted rounded-lg appearance-none cursor-pointer" />
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px]">
                          <label className="text-muted-foreground font-bold uppercase tracking-wider">Y Offset</label>
                          <span className="font-mono text-foreground bg-muted/40 px-1.5 py-0.5 rounded">{(offsetY * 100).toFixed(0)}%</span>
                        </div>
                        <input type="range" min="-1" max="1" step="0.01" value={offsetY} onChange={e => setOffsetY(parseFloat(e.target.value))} className="w-full accent-primary h-1 bg-muted rounded-lg appearance-none cursor-pointer" />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
            
            <div className="md:hidden pt-4 pb-8">
              <Button variant="destructive" className="w-full" onClick={() => setShowDeleteConfirm(true)}>
                <Trash2 className="h-4 w-4 mr-2" /> Delete Image
              </Button>
            </div>
          </div>
        </div>
      </div>

      <FramePickerDialog 
        open={showFramePicker} 
        onOpenChange={setShowFramePicker} 
        onSelect={setPendingFrameId} 
      />

      {frameMetadata && (
        <PersonalizeFrameDialog
          open={showPersonalizeModal}
          onOpenChange={setShowPersonalizeModal}
          frame={frameMetadata}
          onPersonalized={handlePersonalized}
        />
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Image"
        description="Are you sure you want to delete this image? This action cannot be undone."
        confirmLabel="Delete Image"
        onConfirm={handleDelete}
      />
    </div>
  );
}
