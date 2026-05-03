"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Frame, framesApi } from "@/lib/api/frames";
import { adminApi } from "@/lib/api/admin";
import { toast } from "sonner";
import { Plus, Search, Edit, Trash2, Crown, Image as ImageIcon, UploadCloud, Loader2, Wand2, Type } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { generateMockSvgFile } from "@/lib/utils/svg-generator";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pagination } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/use-debounce";

const LIMIT = 20;

export default function AdminFramesPage() {
  const [frames, setFrames] = useState<Frame[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Modals state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingFrame, setEditingFrame] = useState<Frame | null>(null);
  
  const [showSvgUpload, setShowSvgUpload] = useState<Frame | null>(null);
  const [hydratingId, setHydratingId] = useState<string | null>(null);

  const fetchFrames = useCallback(async () => {
    try {
      setLoading(true);
      const { data, total } = await framesApi.list({ limit: LIMIT, page, search: debouncedSearch, sortBy: "createdAt", sortOrder: "DESC" });
      setFrames(data);
      setTotal(total);
    } catch {
      toast.error("Failed to fetch frames");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchFrames();
  }, [fetchFrames]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      await adminApi.deleteFrame(showDeleteConfirm.id);
      toast.success(`Deleted frame ${showDeleteConfirm.name}`);
      fetchFrames();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete frame");
    }
  };

  const openCreateModal = () => {
    setEditingFrame(null);
    setShowFormModal(true);
  };

  const hydrateAndOpen = async (id: string, type: "edit" | "upload") => {
    try {
      setHydratingId(id);
      const fullFrame = await framesApi.getById(id);
      if (type === "edit") {
        setEditingFrame(fullFrame);
        setShowFormModal(true);
      } else {
        setShowSvgUpload(fullFrame);
      }
    } catch {
      toast.error("Failed to load frame details");
    } finally {
      setHydratingId(null);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-premium">Manage Frames</h1>
          <p className="text-sm text-muted-foreground mt-1">Add, edit, and organize system frames.</p>
        </div>
        
        <Button variant="premium" onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-2" /> Create Frame
        </Button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
        <div className="w-full md:w-96">
          <Input 
            icon={<Search className="h-4 w-4" />}
            placeholder="Search frames by name or slug..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground text-xs uppercase border-b border-border/50 tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">Frame</th>
                <th className="px-5 py-3 font-semibold hidden md:table-cell">Slug</th>
                <th className="px-5 py-3 font-semibold">Specs</th>
                <th className="px-5 py-3 font-semibold hidden lg:table-cell">Usage</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-premium mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">Loading frames...</p>
                  </td>
                </tr>
              ) : frames.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <p className="text-muted-foreground text-sm">No frames found matching your criteria.</p>
                  </td>
                </tr>
              ) : (
                frames.map((frame) => (
                  <tr key={frame.id} className="hover:bg-muted/10 transition-colors group">
                    <td className="px-5 py-4 align-middle">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 shrink-0 rounded-lg bg-muted/50 border border-border/50 flex items-center justify-center overflow-hidden">
                          {frame.thumbnailUrl ? (
                            <img src={frame.thumbnailUrl} alt="" className="object-cover h-full w-full" crossOrigin="anonymous" />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-muted-foreground/30" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
                            {frame.name}
                            {frame.isPremium && <Crown className="h-3 w-3 text-premium ml-1" />}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-1 max-w-[200px] truncate uppercase tracking-wider font-medium">
                            {frame.categories.length > 0 ? frame.categories.map(c => c.name).join(", ") : "Uncategorized"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-middle text-muted-foreground font-mono text-[11px] hidden md:table-cell">
                      {frame.slug}
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <div className="flex flex-col gap-1.5">
                        <span className="inline-block w-max rounded bg-muted/40 border border-border/50 px-2 py-0.5 text-[10px] font-bold text-foreground">
                          {frame.aspectRatio}
                        </span>
                        <span className="text-[10px] text-muted-foreground uppercase font-semibold">{frame.orientation}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-middle hidden lg:table-cell">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">{frame.applyCount}</span>
                        <span className="text-[10px] text-muted-foreground uppercase">Applies</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-middle text-right">
                      <div className="flex justify-end items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="ghost" size="icon"
                          title="Upload SVG"
                          disabled={hydratingId === frame.id}
                          onClick={() => hydrateAndOpen(frame.id, "upload")}
                        >
                          {hydratingId === frame.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4 text-premium" />}
                        </Button>
                        <Button 
                          variant="ghost" size="icon"
                          title="Edit"
                          disabled={hydratingId === frame.id}
                          onClick={() => hydrateAndOpen(frame.id, "edit")}
                        >
                          {hydratingId === frame.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Edit className="h-4 w-4" />}
                        </Button>
                        <Button 
                          variant="ghost" size="icon"
                          title="Delete"
                          className="hover:bg-destructive/10 hover:text-destructive"
                          disabled={hydratingId === frame.id}
                          onClick={() => setShowDeleteConfirm({ id: frame.id, name: frame.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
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
        open={!!showDeleteConfirm}
        onOpenChange={(o) => !o && setShowDeleteConfirm(null)}
        title="Delete Frame"
        description={`Are you sure you want to delete "${showDeleteConfirm?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Frame"
        onConfirm={handleDelete}
      />

      <FrameFormDialog 
        open={showFormModal} 
        onOpenChange={setShowFormModal} 
        frame={editingFrame} 
        onSuccess={fetchFrames} 
      />

      <SvgUploadDialog 
        open={!!showSvgUpload} 
        onOpenChange={(o) => !o && setShowSvgUpload(null)} 
        frame={showSvgUpload} 
        onSuccess={fetchFrames} 
      />
    </div>
  );
}

// ----------------------------------------------------------------------
// Sub-components for Modals
// ----------------------------------------------------------------------

function TitlePlacementPreview({ x, y, w, h, align, text }: { x: number, y: number, w: number, h: number, align: string, text: string }) {
  return (
    <div className="relative aspect-video w-full rounded-lg bg-black/90 border border-border/50 overflow-hidden flex items-center justify-center">
      {/* Represent the photo area */}
      <div className="absolute inset-[15%] rounded-sm bg-muted/20 border border-dashed border-muted-foreground/30 flex items-center justify-center">
        <span className="text-[10px] text-muted-foreground uppercase font-medium">Photo Area</span>
      </div>
      
      {/* Represent the title box */}
      <div 
        className="absolute border border-primary/50 bg-primary/10 flex flex-col justify-center px-1 overflow-hidden"
        style={{
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: `${w * 100}%`,
          height: `${h * 100}%`,
        }}
      >
        <div 
          className="w-full text-[10px] text-white/90 font-bold truncate leading-none"
          style={{ textAlign: align as any }}
        >
          {text || "Sample Title"}
        </div>
      </div>

      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/50 text-[9px] text-white/50 border border-white/10">
        Canvas (16:9)
      </div>
    </div>
  );
}

function FrameFormDialog({ open, onOpenChange, frame, onSuccess }: { open: boolean, onOpenChange: (open: boolean) => void, frame: Frame | null, onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [price, setPrice] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");

  // Title Config
  const [hasTitle, setHasTitle] = useState(false);
  const [titleText, setTitleText] = useState("Default Title");
  const [titleFont, setTitleFont] = useState("Inter");
  const [titleFontSize, setTitleFontSize] = useState("0.05");
  const [titleColor, setTitleColor] = useState("#ffffff");
  const [titleX, setTitleX] = useState("0.1");
  const [titleY, setTitleY] = useState("0.78");
  const [titleW, setTitleW] = useState("0.8");
  const [titleH, setTitleH] = useState("0.08");
  const [titleAlign, setTitleAlign] = useState<"left" | "center" | "right">("center");

  useEffect(() => {
    if (open) {
      if (frame) {
        setName(frame.name);
        setDescription(frame.description || "");
        setIsPremium(frame.isPremium);
        setPrice(frame.price?.toString() || "");
        setWidth(frame.width.toString());
        setHeight(frame.height.toString());

        const tc = frame.metadata?.titleConfig;
        if (tc) {
          setHasTitle(true);
          setTitleText(tc.text);
          setTitleFont(tc.fontFamily);
          setTitleFontSize(tc.fontSizeRatio.toString());
          setTitleColor(tc.color);
          setTitleX(tc.position.x.toString());
          setTitleY(tc.position.y.toString());
          setTitleW(tc.position.width.toString());
          setTitleH(tc.position.height.toString());
          setTitleAlign(tc.align);
        } else {
          setHasTitle(false);
        }
      } else {
        setName(""); setDescription(""); setIsPremium(false); setPrice(""); setWidth("1000"); setHeight("1000");
        setHasTitle(false);
      }
    }
  }, [open, frame]);

  const getGcd = (a: number, b: number): number => {
    return b === 0 ? a : getGcd(b, a % b);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const w = parseInt(width);
      const h = parseInt(height);
      const gcd = getGcd(w, h);
      const aspectRatio = `${w / gcd}:${h / gcd}`;
      const orientation = w > h ? "landscape" : w < h ? "portrait" : "square";

      const payload: any = {
        name, description,
        isPremium, price: price ? parseFloat(price) : undefined,
        width: w, height: h,
        aspectRatio, orientation,
      };

      if (hasTitle) {
        payload.metadata = {
          ...frame?.metadata,
          titleConfig: {
            text: titleText,
            fontFamily: titleFont,
            fontSizeRatio: parseFloat(titleFontSize),
            color: titleColor,
            position: {
              x: parseFloat(titleX),
              y: parseFloat(titleY),
              width: parseFloat(titleW),
              height: parseFloat(titleH),
            },
            align: titleAlign,
          }
        };
      } else if (frame?.metadata?.titleConfig) {
        payload.metadata = { ...frame.metadata };
        delete payload.metadata.titleConfig;
      }

      if (frame) {
        await adminApi.updateFrame(frame.id, payload);
        toast.success("Frame updated");
      } else {
        await adminApi.createFrame(payload);
        toast.success("Frame created");
      }
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to save frame");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader onClose={() => onOpenChange(false)}>
            <DialogTitle>{frame ? "Edit Frame" : "Create New Frame"}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4 max-h-[60vh] overflow-y-auto">
            <Input label="Name" required value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Golden Vintage" />
            <Textarea label="Description" value={description} onChange={e => setDescription(e.target.value)} rows={2} />
            
            <div className="grid grid-cols-2 gap-4">
              <Input type="number" label="Width (px)" required min="1" value={width} onChange={e => setWidth(e.target.value)} />
              <Input type="number" label="Height (px)" required min="1" value={height} onChange={e => setHeight(e.target.value)} />
            </div>

            <div className="p-4 bg-muted/20 border border-border/50 rounded-lg space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input 
                  type="checkbox" 
                  checked={isPremium} 
                  onChange={e => setIsPremium(e.target.checked)}
                  className="rounded border-border/50 bg-background accent-premium"
                />
                Premium Frame <Crown className="h-3.5 w-3.5 text-premium ml-1" />
              </label>
              
              {isPremium && (
                <Input type="number" step="0.01" label="Price (USD)" value={price} onChange={e => setPrice(e.target.value)} />
              )}
            </div>

            <div className="p-4 bg-muted/20 border border-border/50 rounded-lg space-y-4">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input 
                  type="checkbox" 
                  checked={hasTitle} 
                  onChange={e => setHasTitle(e.target.checked)}
                  className="rounded border-border/50 bg-background accent-primary"
                />
                Enable Title Rendering <Type className="h-3.5 w-3.5 text-primary ml-1" />
              </label>

              {hasTitle && (
                <div className="space-y-4 pt-2 border-t border-border/30">
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 flex gap-3 text-[11px] leading-relaxed text-primary/80">
                    <Type className="h-4 w-4 shrink-0" />
                    <p>
                      Title text is rendered by the backend. Changing these settings only affects <strong>newly generated</strong> assets. 
                      Regenerate assets in the "Upload SVG" dialog to apply changes to existing frames.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Live Placement Preview</label>
                    <TitlePlacementPreview 
                      x={parseFloat(titleX)} 
                      y={parseFloat(titleY)} 
                      w={parseFloat(titleW)} 
                      h={parseFloat(titleH)} 
                      align={titleAlign}
                      text={titleText}
                    />
                  </div>

                  <Input label="Default Text" value={titleText} onChange={e => setTitleText(e.target.value)} />
                  
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Font Family" value={titleFont} onChange={e => setTitleFont(e.target.value)} />
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-muted-foreground">Alignment</label>
                      <select 
                        value={titleAlign} 
                        onChange={e => setTitleAlign(e.target.value as any)}
                        className="w-full h-9 rounded-lg border border-border/60 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Font Size Ratio" type="number" step="0.001" value={titleFontSize} onChange={e => setTitleFontSize(e.target.value)} />
                    <Input label="Text Color" type="color" className="h-9 p-1" value={titleColor} onChange={e => setTitleColor(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="X (0-1)" type="number" step="0.01" value={titleX} onChange={e => setTitleX(e.target.value)} />
                    <Input label="Y (0-1)" type="number" step="0.01" value={titleY} onChange={e => setTitleY(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Width (0-1)" type="number" step="0.01" value={titleW} onChange={e => setTitleW(e.target.value)} />
                    <Input label="Height (0-1)" type="number" step="0.01" value={titleH} onChange={e => setTitleH(e.target.value)} />
                  </div>
                </div>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="premium" loading={loading}>{frame ? "Save Changes" : "Create Frame"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SvgUploadDialog({ open, onOpenChange, frame, onSuccess }: { open: boolean, onOpenChange: (open: boolean) => void, frame: Frame | null, onSuccess: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setFile(null);
  }, [open]);

  const handleUpload = async () => {
    if (!file || !frame) return;
    try {
      setLoading(true);
      await adminApi.uploadFrameAssets(frame.id, file);
      toast.success("SVG uploaded successfully! Thumbnails generated.");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to upload SVG");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMock = () => {
    if (!frame) return;
    try {
      const mockFile = generateMockSvgFile(frame.width, frame.height, frame.name, frame.metadata?.titleConfig);
      setFile(mockFile);
      toast.success("Mock SVG generated and ready for upload.");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate SVG");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader onClose={() => onOpenChange(false)}>
          <DialogTitle>Upload SVG Asset</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p className="text-sm text-muted-foreground mb-4">
            Upload the master SVG file for <strong>{frame?.name}</strong>. The server will automatically generate render thumbnails.
          </p>
          
          <div className="space-y-4">
            <div 
              className="border-2 border-dashed border-border/50 hover:border-premium/50 rounded-xl p-6 text-center cursor-pointer bg-muted/10 transition-colors"
              onClick={() => inputRef.current?.click()}
            >
              <input 
                type="file" ref={inputRef} className="hidden" 
                accept=".svg"
                onChange={e => setFile(e.target.files?.[0] || null)} 
              />
              <UploadCloud className="h-8 w-8 text-premium mx-auto mb-2 opacity-80" />
              {file ? (
                <p className="text-sm font-medium text-premium truncate">{file.name}</p>
              ) : (
                <p className="text-sm font-medium text-muted-foreground">Click to select SVG file</p>
              )}
            </div>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/50" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">Or</span></div>
            </div>

            <Button variant="outline" className="w-full" onClick={handleGenerateMock} type="button">
              <Wand2 className="h-4 w-4 mr-2" /> Generate Mock SVG
            </Button>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="premium" onClick={handleUpload} disabled={!file} loading={loading}>Upload & Process</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
