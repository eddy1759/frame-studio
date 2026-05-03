"use client";

import { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Share2, Eye, EyeOff, LayoutGrid, Plus, RefreshCw, ImageIcon, Settings2, Trash2, CheckCircle2, AlertCircle, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { albumsApi, AlbumDetail, AlbumImageItem, ShortCodeAvailability } from "@/lib/api/albums";
import { UploadDropzone } from "@/components/images/UploadDropzone";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

export default function AlbumDetailPage({ params }: { params: Promise<{ shortCode: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const currentShortCode = resolvedParams.shortCode;
  
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [images, setImages] = useState<AlbumImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  
  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editShortCode, setEditShortCode] = useState("");
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ShortCode Availability
  const [scAvailability, setScAvailability] = useState<ShortCodeAvailability | null>(null);
  const [checkingSC, setCheckingSC] = useState(false);

  const fetchAlbumDetail = useCallback(async () => {
    try {
      setLoading(true);
      const data = await albumsApi.getByShortCode(currentShortCode);
      setAlbum(data);
      setEditName(data.name);
      setEditDesc(data.description || "");
      setEditShortCode(data.shortCode);
      setEditIsPublic(data.isPublic);
      
      fetchAlbumImages(data.id);
    } catch (error) {
      console.error("Failed to fetch album detail:", error);
      toast.error("Album not found");
      router.push("/app/albums");
    } finally {
      setLoading(false);
    }
  }, [currentShortCode, router]);

  const fetchAlbumImages = async (albumId: string) => {
    try {
      setImagesLoading(true);
      const res = await albumsApi.getImages(albumId);
      setImages(res.data);
    } catch (error) {
      console.error("Failed to fetch album images:", error);
    } finally {
      setImagesLoading(false);
    }
  };

  useEffect(() => {
    fetchAlbumDetail();
  }, [fetchAlbumDetail]);

  // Debounced ShortCode Check
  useEffect(() => {
    if (!isEditing || !editShortCode || editShortCode === album?.shortCode) {
      setScAvailability(null);
      setCheckingSC(false);
      return;
    }

    if (editShortCode.length < 4) {
      setScAvailability({ shortCode: editShortCode, available: false, valid: false, message: "Shortcode too short" });
      return;
    }

    setCheckingSC(true);
    const timer = setTimeout(async () => {
      try {
        const res = await albumsApi.checkShortCodeAvailability({ 
          shortCode: editShortCode, 
          excludeAlbumId: album?.id 
        });
        setScAvailability(res);
        if (res.valid) {
          setEditShortCode(res.shortCode); // Use normalized
        }
      } catch (err) {
        console.error("Shortcode check failed", err);
      } finally {
        setCheckingSC(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [editShortCode, isEditing, album?.shortCode, album?.id]);

  const handleShare = () => {
    if (!album) return;
    const url = window.location.origin + album.sharePath;
    navigator.clipboard.writeText(url);
    toast.success("Public album link copied to clipboard");
  };

  const handleUpdateAlbum = async () => {
    if (!album) return;
    if (!editName.trim()) {
      toast.error("Album name is required");
      return;
    }

    if (editShortCode !== album.shortCode && scAvailability && (!scAvailability.available || !scAvailability.valid)) {
      toast.error(scAvailability.message || "Invalid shortcode");
      return;
    }

    try {
      setSaving(true);
      const updated = await albumsApi.update(album.id, {
        name: editName.trim(),
        description: editDesc,
        shortCode: editShortCode,
        isPublic: editIsPublic
      });
      
      setAlbum(updated);
      setIsEditing(false);
      toast.success("Album updated successfully");
      
      if (updated.shortCode !== currentShortCode) {
        router.replace(`/app/albums/${updated.shortCode}`);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update album");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAlbum = async () => {
    if (!album) return;
    try {
      await albumsApi.delete(album.id);
      toast.success("Album deleted");
      router.push("/app/albums");
    } catch {
      toast.error("Failed to delete album");
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!album) return null;

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-border/40 pb-6">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <Link href="/app/albums" className="mt-1 text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted shrink-0 border border-transparent hover:border-border/50">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-4 max-w-2xl bg-muted/20 p-6 rounded-2xl border border-border/40 shadow-inner">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Album Name</label>
                  <Input 
                    value={editName} 
                    onChange={e => setEditName(e.target.value)} 
                    placeholder="Album Name"
                    className="text-lg font-bold h-11"
                  />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Custom Shortcode</label>
                    {checkingSC && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                  </div>
                  <div className="relative">
                    <Input 
                      value={editShortCode} 
                      onChange={e => setEditShortCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} 
                      placeholder="short-code"
                      className={cn(
                        "font-mono text-sm h-11",
                        scAvailability?.valid === false || scAvailability?.available === false ? "border-destructive focus-visible:ring-destructive" : 
                        scAvailability?.available === true ? "border-success focus-visible:ring-success" : ""
                      )}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                       {scAvailability?.available === true && scAvailability.valid && <CheckCircle2 className="h-4 w-4 text-success" />}
                       {(scAvailability?.available === false || scAvailability?.valid === false) && <AlertCircle className="h-4 w-4 text-destructive" />}
                    </div>
                  </div>
                  {scAvailability?.message && (
                    <p className={cn("text-[10px] px-1", scAvailability.valid ? "text-muted-foreground" : "text-destructive")}>{scAvailability.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Description</label>
                  <Textarea 
                    value={editDesc} 
                    onChange={e => setEditDesc(e.target.value)} 
                    placeholder="Description (Optional)"
                    rows={3}
                  />
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <Button onClick={handleUpdateAlbum} loading={saving} disabled={saving || (editShortCode !== album.shortCode && scAvailability?.available === false)} className="px-6">
                    <Save className="h-4 w-4 mr-2" /> Save Changes
                  </Button>
                  <Button variant="ghost" onClick={() => {
                    setIsEditing(false);
                    setEditName(album.name);
                    setEditDesc(album.description || "");
                    setEditShortCode(album.shortCode);
                  }}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{album.name}</h1>
                  {album.isPublic ? (
                    <span className="flex items-center gap-1 text-[10px] bg-success/10 text-success border border-success/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      <Eye className="h-3 w-3" /> Public
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] bg-muted text-muted-foreground border border-border/50 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      <EyeOff className="h-3 w-3" /> Private
                    </span>
                  )}
                </div>
                {album.description && (
                  <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">{album.description}</p>
                )}
                <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2 bg-muted/50 px-2 py-1 rounded border border-border/50">
                    <span className="font-bold text-foreground">Shortcode:</span>
                    <span className="font-mono text-primary">{album.shortCode}</span>
                  </div>
                  <div className="h-4 w-px bg-border/50" />
                  <span>{images.length} images</span>
                  <div className="h-4 w-px bg-border/50" />
                  <span>Using frame: <span className="font-medium text-foreground">{album.frame.name}</span></span>
                </div>
              </>
            )}
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {!isEditing && (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Settings2 className="h-4 w-4 mr-2" /> Edit Details
              </Button>
              {album.isPublic && (
                <Button variant="secondary" size="sm" onClick={handleShare}>
                  <Share2 className="h-4 w-4 mr-2" /> Share Link
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(true)} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-primary" /> Album Images
          </h2>
          <Button size="sm" onClick={() => setShowUpload(true)} className="shadow-md">
            <Plus className="h-4 w-4 mr-2" /> Upload to Album
          </Button>
        </div>

        {imagesLoading && images.length === 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-muted/40 animate-pulse border border-border/40" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 border border-dashed border-border/50 rounded-2xl bg-card/50 text-center">
            <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground/30" />
            </div>
            <h3 className="text-lg font-medium">No images in this album</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-8 max-w-xs mx-auto">Upload images directly to this album to showcase them in this collection.</p>
            <Button onClick={() => setShowUpload(true)} className="px-8">
              Upload First Image
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {images.map((img) => (
              <Link 
                key={img.id} 
                href={img.isImageOwner ? `/app/library/${img.imageId}` : `/app/albums/${album.shortCode}/images/${img.imageId}`}
                className="group relative aspect-square rounded-xl bg-muted/20 border border-border/50 overflow-hidden shadow-sm hover:border-primary/50 transition-all duration-300 hover:shadow-md hover:-translate-y-1"
              >
                <img 
                  src={img.mediumUrl || img.thumbnailUrl || "/placeholder.png"} 
                  alt="Album Item" 
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" 
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <div className="bg-white/20 backdrop-blur-md p-2 rounded-full border border-white/30 text-white shadow-xl">
                      <Plus className="h-4 w-4" />
                   </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showUpload && (
        <UploadDropzone 
          albumShortCode={album.shortCode}
          onClose={() => setShowUpload(false)}
          onSuccess={() => {
            fetchAlbumImages(album.id);
            toast.success("Upload successful. Image will appear shortly.");
          }}
        />
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Album"
        description="Are you absolutely sure you want to delete this album? This will not delete the original images in your library, but the collection will no longer be accessible."
        confirmLabel="Delete Album"
        onConfirm={handleDeleteAlbum}
      />
    </div>
  );
}
