"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api/admin";
import { toast } from "sonner";
import { Tags, Plus, Edit, Trash2, FolderTree, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@/components/ui/dialog";

type Category = { id: string; name: string; slug: string; description?: string };
type Tag = { id: string; name: string };

export default function AdminTaxonomyPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [catModal, setCatModal] = useState<{ open: boolean; data: Category | null }>({ open: false, data: null });
  const [tagModal, setTagModal] = useState<{ open: boolean; data: Tag | null }>({ open: false, data: null });
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'category' | 'tag'; id: string; name: string } | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [cats, tgs] = await Promise.all([
        adminApi.listCategories(),
        adminApi.listTags()
      ]);
      setCategories(cats);
      setTags(tgs);
    } catch {
      toast.error("Failed to load taxonomy data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      if (deleteConfirm.type === 'category') {
        await adminApi.deleteCategory(deleteConfirm.id);
        toast.success(`Category ${deleteConfirm.name} deleted`);
      } else {
        await adminApi.deleteTag(deleteConfirm.id);
        toast.success(`Tag ${deleteConfirm.name} deleted`);
      }
      fetchData();
    } catch (error: any) {
      toast.error(error.message || `Failed to delete ${deleteConfirm.type}`);
    }
  };

  return (
    <div className="flex-1 space-y-8 p-6 md:p-8 max-w-[1200px] mx-auto">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-premium flex items-center gap-2">
            <Tags className="h-6 w-6" /> Taxonomy Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Manage system categories and tags for frame organization.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Categories Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FolderTree className="h-5 w-5 text-muted-foreground" /> Categories
            </h2>
            <Button size="sm" onClick={() => setCatModal({ open: true, data: null })}>
              <Plus className="h-4 w-4 mr-2" /> Add Category
            </Button>
          </div>
          
          <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/30 text-muted-foreground text-xs uppercase border-b border-border/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Name & Slug</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {loading ? (
                  <tr><td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">No categories found.</td></tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-muted/10">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{cat.name}</p>
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">{cat.slug}</p>
                        {cat.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{cat.description}</p>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => setCatModal({ open: true, data: cat })}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground" onClick={() => setDeleteConfirm({ type: 'category', id: cat.id, name: cat.name })}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tags Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <LayoutList className="h-5 w-5 text-muted-foreground" /> Tags
            </h2>
            <Button size="sm" onClick={() => setTagModal({ open: true, data: null })}>
              <Plus className="h-4 w-4 mr-2" /> Add Tag
            </Button>
          </div>
          
          <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/30 text-muted-foreground text-xs uppercase border-b border-border/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {loading ? (
                  <tr><td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : tags.length === 0 ? (
                  <tr><td colSpan={2} className="px-4 py-8 text-center text-muted-foreground">No tags found.</td></tr>
                ) : (
                  tags.map((tag) => (
                    <tr key={tag.id} className="hover:bg-muted/10">
                      <td className="px-4 py-3 font-medium">{tag.name}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => setTagModal({ open: true, data: tag })}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground" onClick={() => setDeleteConfirm({ type: 'tag', id: tag.id, name: tag.name })}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>

      <ConfirmDialog
        open={!!deleteConfirm}
        onOpenChange={(o) => !o && setDeleteConfirm(null)}
        title={`Delete ${deleteConfirm?.type}`}
        description={`Are you sure you want to delete the ${deleteConfirm?.type} "${deleteConfirm?.name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />

      {/* Category Modal */}
      <CategoryModal 
        open={catModal.open} 
        data={catModal.data} 
        onClose={() => setCatModal({ open: false, data: null })} 
        onSuccess={fetchData} 
      />

      {/* Tag Modal */}
      <TagModal 
        open={tagModal.open} 
        data={tagModal.data} 
        onClose={() => setTagModal({ open: false, data: null })} 
        onSuccess={fetchData} 
      />
    </div>
  );
}

// Sub-components

function CategoryModal({ open, data, onClose, onSuccess }: { open: boolean; data: Category | null; onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(data?.name || "");
      setSlug(data?.slug || "");
      setDescription(data?.description || "");
    }
  }, [open, data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (data) {
        await adminApi.updateCategory(data.id, { name, slug: slug || undefined, description });
        toast.success("Category updated");
      } else {
        await adminApi.createCategory({ name, slug: slug || undefined, description });
        toast.success("Category created");
      }
      onSuccess();
      onClose();
    } catch {
      toast.error("Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader onClose={onClose}>
            <DialogTitle>{data ? "Edit Category" : "Add Category"}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Input label="Name" required value={name} onChange={e => setName(e.target.value)} />
            <Input label="Slug (optional)" value={slug} onChange={e => setSlug(e.target.value)} />
            <Textarea label="Description" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TagModal({ open, data, onClose, onSuccess }: { open: boolean; data: Tag | null; onClose: () => void; onSuccess: () => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setName(data?.name || "");
  }, [open, data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (data) {
        await adminApi.updateTag(data.id, { name });
        toast.success("Tag updated");
      } else {
        await adminApi.createTag({ name });
        toast.success("Tag created");
      }
      onSuccess();
      onClose();
    } catch {
      toast.error("Failed to save tag");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <form onSubmit={handleSubmit}>
          <DialogHeader onClose={onClose}>
            <DialogTitle>{data ? "Edit Tag" : "Add Tag"}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Input label="Tag Name" required value={name} onChange={e => setName(e.target.value)} />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
