import { apiFetch } from "./client";

export interface ImageVariant {
  cdnUrl: string;
  width: number;
  height: number;
  fileSize: number;
  mimeType: string;
}

export interface ImageRecord {
  id: string;
  title: string | null;
  description: string | null;
  fileSize: number;
  mimeType: string;
  is360: boolean;
  processingStatus: "pending" | "uploaded" | "processing" | "completed" | "failed";
  frameRenderStatus: "none" | "ready" | "pending_reprocess" | "processing";
  activeRenderRevision: number;
  frameId: string | null;
  pendingFrameId: string | null;
  createdAt: string;
  updatedAt: string;
  thumbnailUrl: string | null;
  width: number;
  height: number;
  aspectRatio: string;
  orientation: "landscape" | "portrait" | "square";
  variants: {
    original: ImageVariant;
    thumbnail: ImageVariant;
    medium: ImageVariant;
    large: ImageVariant;
  };
  frameInfo?: {
    id: string;
    name: string;
    thumbnailUrl: string | null;
  } | null;
  renderTransform: any;
  pendingRenderTransform: any;
  finalRender: {
    cdnUrl: string;
    width: number;
    height: number;
    revision: number;
  } | null;
}

export const imagesApi = {
  requestUploadUrl: (data: { 
    filename: string; 
    mimeType: string; 
    fileSize: number; 
    albumShortCode?: string;
    frameId?: string; 
    is360?: boolean 
  }) => {
    return apiFetch<{ 
      presignedUrl: string; 
      uploadSessionId: string; 
      imageId: string;
      storageKey: string;
      expiresAt: string; 
      maxFileSize: number;
    }>("images/upload-url", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  completeUpload: (id: string, data: { title?: string; description?: string; transform?: any }) => {
    return apiFetch("images/" + id + "/complete", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getStorageSummary: () => {
    return apiFetch<{ storageUsed: number; storageLimit: number; remaining: number }>("images/storage");
  },

  list: async (params?: Record<string, any>): Promise<{ data: ImageRecord[]; total: number }> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(k, String(v));
        }
      });
    }
    // Backend returns { data: ImageRecord[], meta: { pagination: { total } } }
    // apiFetch already unwraps the outer envelope's .data
    const res = await apiFetch<{ data: ImageRecord[]; meta: { pagination: { total: number } } }>(`images?${searchParams.toString()}`);
    return { data: res.data || [], total: res.meta?.pagination?.total ?? 0 };
  },

  getById: (id: string) => {
    return apiFetch<ImageRecord>(`images/${id}`);
  },

  getProcessingStatus: (id: string) => {
    return apiFetch<{ imageId: string; processingStatus: string; variants: string[]; completedAt: string | null }>(`images/${id}/processing-status`);
  },

  update: (id: string, data: { title?: string; description?: string; frameId?: string | null; transform?: any | null }) => {
    return apiFetch<ImageRecord>(`images/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  reprocess: (id: string, data?: { expectedActiveRenderRevision?: number }) => {
    return apiFetch<{ 
      imageId: string; 
      frameId: string | null;
      frameRenderStatus: "none" | "pending_reprocess" | "processing" | "ready";
      pendingFrameId: string | null;
      activeRenderRevision: number;
      queued: boolean;
      message: string;
    }>(`images/${id}/reprocess`, {
      method: "POST",
      body: JSON.stringify(data || {}),
    });
  },

  batchGet: (ids: string[]) => {
    return apiFetch<ImageRecord[]>('images/batch', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  delete: (id: string) => {
    return apiFetch(`images/${id}`, { method: 'DELETE' });
  },
};
