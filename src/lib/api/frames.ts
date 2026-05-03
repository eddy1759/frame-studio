import { apiFetch } from "./client";

export type FrameImagePlacement = {
  version: 1;
  fit: "cover";
  window: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
};

export type FrameTitleConfig = {
  text: string;
  fontFamily: string;
  fontWeight?: string | number;
  fontSizeRatio: number;
  color: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  align: "left" | "center" | "right";
};

export type FramePersonalizationMetadata = {
  kind: "title-customization";
  sourceFrameId: string;
  customTitle: string;
};

export type SceneCorner = { x: number; y: number };

export type FrameScenePlacement = {
  version: 1;
  transform: "affine-quad";
  fit: "cover";
  corners: {
    topLeft: SceneCorner;
    topRight: SceneCorner;
    bottomRight: SceneCorner;
    bottomLeft: SceneCorner;
  };
};

export type FrameMetadata = {
  imagePlacement?: FrameImagePlacement;
  titleConfig?: FrameTitleConfig;
  personalization?: FramePersonalizationMetadata;
  renderMode?: "overlay" | "scene";
  scenePlacement?: FrameScenePlacement;
  scenePlacementStatus?: "pending_annotation" | "ready";
} | null;

export interface Frame {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isPremium: boolean;
  price: number | null;
  currency: string;
  width: number;
  height: number;
  aspectRatio: string;
  orientation: "landscape" | "portrait" | "square";
  createdAt: string;
  applyCount: number;
  thumbnailUrl: string | null;
  editorPreviewUrl: string | null;
  categories: { id: string; name: string; slug: string }[];
  tags: { id: string; name: string }[];
  isSaved?: boolean;
  metadata?: FrameMetadata;
}

export const framesApi = {
  list: async (params?: Record<string, any>): Promise<{ data: Frame[]; total: number }> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(k, String(v));
        }
      });
    }
    const res = await apiFetch<{ items: Frame[]; pagination: { total: number } }>(`frames?${searchParams.toString()}`);
    return { data: res.items || [], total: res.pagination?.total || 0 };
  },

  getPopular: async (limit = 20): Promise<Frame[]> => {
    const res = await apiFetch<{ items: Frame[] }>(`frames/popular?limit=${limit}`);
    return res.items || [];
  },

  getSaved: async (page = 1, limit = 20): Promise<{ data: Frame[]; total: number }> => {
    const res = await apiFetch<{ items: Frame[]; pagination: { total: number } }>(`frames/saved?page=${page}&limit=${limit}`);
    return { data: res.items || [], total: res.pagination?.total || 0 };
  },

  getBySlug: (slug: string): Promise<Frame> => {
    return apiFetch<Frame>(`frames/slug/${slug}`);
  },

  getById: (id: string): Promise<Frame> => {
    return apiFetch<Frame>(`frames/${id}`);
  },

  getCategories: (): Promise<{ id: string; name: string; slug: string; frameCount?: number }[]> => {
    return apiFetch<{ id: string; name: string; slug: string; frameCount?: number }[]>("frames/categories");
  },

  getCategoryBySlug: (slug: string): Promise<{ id: string; name: string; slug: string }> => {
    return apiFetch<{ id: string; name: string; slug: string }>(`frames/categories/${slug}`);
  },

  getTags: (params?: { limit?: number; search?: string }): Promise<{ id: string; name: string }[]> => {
    const sp = new URLSearchParams();
    if (params?.limit) sp.append('limit', String(params.limit));
    if (params?.search) sp.append('search', params.search);
    return apiFetch<{ id: string; name: string }[]>(`frames/tags?${sp.toString()}`);
  },

  save: (id: string): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>(`frames/${id}/save`, { method: "POST" });
  },

  unsave: (id: string): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>(`frames/${id}/save`, { method: "DELETE" });
  },

  apply: (id: string): Promise<{ message: string }> => {
    return apiFetch<{ message: string }>(`frames/${id}/apply`, { method: "POST" });
  },

  getSvgUrl: (id: string): Promise<{ url: string }> => {
    return apiFetch<{ url: string }>(`frames/${id}/svg`);
  },

  getEditorPreview: (id: string): Promise<any> => {
    return apiFetch<any>(`frames/${id}/editor-preview`);
  },

  customize: (id: string, data: { customTitle: string }): Promise<Frame> => {
    return apiFetch<Frame>(`frames/${id}/customize`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
};
