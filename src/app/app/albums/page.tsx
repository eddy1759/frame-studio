"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderOpen, Search, Share2, Eye, LayoutGrid, RefreshCw, Plus, Trash2, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import { albumsApi, AlbumSearchItem, ShortCodeAvailability } from "@/lib/api/albums";
import { authApi } from "@/lib/api/auth";
import { FramePickerDialog } from "@/components/frames/FramePickerDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function AlbumsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [albums, setAlbums] = useState<AlbumSearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  // New Album State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFramePicker, setShowFramePicker] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState("");
  const [newAlbumDesc, setNewAlbumDesc] = useState("");
  const [newAlbumShortCode, setNewAlbumShortCode] = useState("");
  const [selectedFrameId, setSelectedFrameId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // ShortCode Availability
  const [scAvailability, setScAvailability] = useState<ShortCodeAvailability | null>(null);
  const [checkingSC, setCheckingSC] = useState(false);

  const fetchAlbums = useCallback(async (ownerId: string, searchStr?: string) => {
    try {
      setLoading(true);
      const res = await albumsApi.search({ ownerId, search: searchStr });
      setAlbums(res.data);
    } catch (error) {
      console.error("Failed to fetch albums:", error);
      toast.error("Failed to load albums");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    authApi.getCurrentSession().then(session => {
      if (session) {
        setUser(session);
        fetchAlbums(session.id);
      } else {
        router.push("/login");
      }
    });
  }, [fetchAlbums, router]);

  // Debounced search
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      fetchAlbums(user.id, search);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, user, fetchAlbums]);

  // Debounced ShortCode Check
  useEffect(() => {
    if (!newAlbumShortCode || newAlbumShortCode.length < 4) {
      setScAvailability(null);
      return;
    }

    setCheckingSC(true);
    const timer = setTimeout(async () => {
      try {
        const res = await albumsApi.checkShortCodeAvailability({ shortCode: newAlbumShortCode });
        setScAvailability(res);
        if (res.valid) {
          setNewAlbumShortCode(res.shortCode); // Use normalized
        }
      } catch (err) {
        console.error("Shortcode check failed", err);
      } finally {
        setCheckingSC(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [newAlbumShortCode]);

  const handleShare = (shortCode: string) => {
    const url = `${window.location.origin}/albums/${shortCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Public album link copied to clipboard");
  };

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      toast.error("Album name is required");
      return;
    }
    if (!selectedFrameId) {
      setShowFramePicker(true);
      return;
    }
    
    if (newAlbumShortCode && scAvailability && (!scAvailability.available || !scAvailability.valid)) {
      toast.error(scAvailability.message || "Invalid shortcode");
      return;
    }
    
    try {
      setCreating(true);
      const album = await albumsApi.create({
        frameId: selectedFrameId,
        name: newAlbumName.trim(),
        description: newAlbumDesc || undefined,
        shortCode: newAlbumShortCode || undefined
      });
      
      toast.success("Album created successfully");
      router.push(`/app/albums/${album.shortCode}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to create album");
    } finally {
      setCreating(false);
    }
  };

  if (loading && albums.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1600px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Albums</h1>
          <p className="text-sm text-muted-foreground mt-1">Organize your framed images into shareable collections.</p>
        </div>
        
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="w-full sm:w-64">
            <Input 
              icon={<Search className="h-4 w-4" />}
              placeholder="Search albums..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Album
          </Button>
        </div>
      </div>

      {albums.length === 0 && !search ? (
        <EmptyState
          icon={<FolderOpen className="h-8 w-8 text-muted-foreground/50" />}
          title="No albums yet"
          description="Create your first album to start organizing and sharing your framed images."
          action={
            <Button onClick={() => setShowCreateModal(true)}>
              Create Album
            </Button>
          }
        />
      ) : albums.length === 0 && search ? (
        <div className="flex flex-col items-center justify-center p-12 bg-card rounded-2xl border border-dashed border-border/50 text-center">
          <Search className="h-10 w-10 text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-medium">No matches found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your search query.</p>
          <Button variant="ghost" className="mt-6" onClick={() => setSearch("")}>Clear Search</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {albums.map((album) => (
            <div key={album.id} className="group flex flex-col overflow-hidden rounded-xl border border-border/50 bg-card hover:border-primary/50 transition-colors shadow-sm hover:shadow-md">
              <Link href={`/app/albums/${album.shortCode}`} className="relative aspect-[4/3] bg-muted/20 overflow-hidden block">
                {album.coverThumbnailUrl ? (
                  <img src={album.coverThumbnailUrl} alt={album.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/30">
                    <LayoutGrid className="h-10 w-10 text-muted-foreground/30 mb-2" />
                    <span className="text-xs text-muted-foreground">No images yet</span>
                  </div>
                )}
                
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div className="absolute bottom-3 left-3 right-3 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="bg-black/60 text-white backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                    {album.renderCount} images
                  </span>
                  <button 
                    onClick={(e) => { e.preventDefault(); handleShare(album.shortCode); }}
                    className="bg-primary/90 text-primary-foreground backdrop-blur-sm p-1.5 rounded hover:bg-primary transition-colors"
                    title="Copy Public Link"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>
              </Link>
              
              <div className="p-4 border-t border-border/50">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-semibold truncate text-base" title={album.name}>
                    <Link href={`/app/albums/${album.shortCode}`} className="hover:text-primary transition-colors">{album.name}</Link>
                  </h3>
                  {album.isPublic ? (
                    <span className="flex items-center gap-1 text-[10px] bg-success/10 text-success border border-success/20 px-1.5 py-0.5 rounded font-medium shrink-0">
                      <Eye className="h-3 w-3" /> Public
                    </span>
                  ) : (
                    <span className="text-[10px] bg-muted text-muted-foreground border border-border/50 px-1.5 py-0.5 rounded font-medium shrink-0">
                      Private
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-[10px] text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded">
                    {album.shortCode}
                  </div>
                  <div className="text-[10px] text-muted-foreground italic">
                    {album.frame.name}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Album Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Create New Album</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-5 pt-4">
            <div className="space-y-2">
              <Input 
                id="name" 
                label="Album Name"
                placeholder="e.g. Summer Vacation" 
                value={newAlbumName} 
                onChange={e => setNewAlbumName(e.target.value)} 
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Custom Shortcode</label>
                {checkingSC && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
              </div>
              <div className="relative">
                <Input 
                  id="shortCode" 
                  placeholder="e.g. summer-2024" 
                  value={newAlbumShortCode} 
                  onChange={e => setNewAlbumShortCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  className={cn(
                    scAvailability?.valid === false || scAvailability?.available === false ? "border-destructive focus-visible:ring-destructive" : 
                    scAvailability?.available === true ? "border-success focus-visible:ring-success" : ""
                  )}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                   {scAvailability?.available === true && scAvailability.valid && <CheckCircle2 className="h-4 w-4 text-success" />}
                   {(scAvailability?.available === false || scAvailability?.valid === false) && <AlertCircle className="h-4 w-4 text-destructive" />}
                </div>
              </div>
              <p className={cn("text-[10px] leading-relaxed", scAvailability?.valid === false || scAvailability?.available === false ? "text-destructive" : "text-muted-foreground")}>
                {scAvailability?.message || "Optional. 4-32 characters, lowercase, numbers, hyphens only."}
              </p>
            </div>

            <div className="space-y-2">
              <Textarea 
                id="description" 
                label="Description (Optional)"
                placeholder="What is this collection about?" 
                value={newAlbumDesc}
                onChange={e => setNewAlbumDesc(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">Frame</label>
              <Button 
                variant="outline" 
                className={cn("w-full justify-between h-11", !selectedFrameId && "border-dashed")}
                onClick={() => setShowFramePicker(true)}
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 opacity-50" />
                  {selectedFrameId ? "Frame Selected" : "Select a Frame"}
                </span>
                <Plus className="h-3 w-3 opacity-50" />
              </Button>
              <p className="text-[10px] text-muted-foreground italic">
                All images in this album will use this frame. You cannot change this later.
              </p>
            </div>
          </DialogBody>
          <DialogFooter className="bg-muted/30 -mx-6 -mb-6 p-6 mt-6 border-t border-border/40">
            <Button variant="ghost" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button 
              onClick={handleCreateAlbum} 
              disabled={!selectedFrameId || !newAlbumName.trim() || creating || (!!newAlbumShortCode && scAvailability?.available === false)}
              loading={creating}
              className="px-8"
            >
              Create Album
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FramePickerDialog 
        open={showFramePicker} 
        onOpenChange={setShowFramePicker} 
        onSelect={(id) => {
          setSelectedFrameId(id);
          setShowFramePicker(false);
        }} 
      />
    </div>
  );
}
