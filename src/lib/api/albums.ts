import { apiFetch } from "./client";

export type AlbumImageItem = {
  id: string;
  imageId: string;
  frameId: string;
  userId: string;
  imageRenderRevision: number;
  thumbnailUrl: string | null;
  mediumUrl: string | null;
  createdAt: string;
  isImageOwner: boolean;
};

export type AlbumImageDetail = {
  id: string;
  albumId: string;
  imageId: string;
  frameId: string;
  userId: string;
  imageRenderRevision: number;
  thumbnailUrl: string | null;
  mediumUrl: string | null;
  largeUrl: string | null;
  createdAt: string;
  isImageOwner: boolean;
};

export interface AlbumSearchItem {
  id: string;
  shortCode: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  owner: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  frame: {
    id: string;
    name: string;
    slug: string;
    isPremium: boolean;
    thumbnailUrl: string | null;
    editorPreviewUrl: string | null;
  };
  renderCount: number;
  coverThumbnailUrl: string | null;
}

export interface CreatedAlbum {
  id: string;
  shortCode: string;
  frameId: string;
  ownerId: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  sharePath: string;
}

export interface AlbumDetail {
  id: string;
  shortCode: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  sharePath: string;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  frame: {
    id: string;
    name: string;
    slug: string;
    isPremium: boolean;
    thumbnailUrl: string | null;
    editorPreviewUrl: string | null;
  };
  stats: {
    viewCount: number;
    shareCount: number;
    renderCount: number;
  };
  previewItems: AlbumImageItem[];
}

export interface ShortCodeAvailability {
  shortCode: string;
  available: boolean;
  valid: boolean;
  message: string;
}

export const albumsApi = {
  create: (data: { 
    frameId: string; 
    name: string; 
    description?: string; 
    shortCode?: string;
  }) => {
    return apiFetch<CreatedAlbum>("albums", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  update: (albumId: string, data: {
    name?: string;
    description?: string;
    shortCode?: string;
    isPublic?: boolean;
  }) => {
    return apiFetch<AlbumDetail>(`albums/${albumId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  checkShortCodeAvailability: (params: {
    shortCode: string;
    excludeAlbumId?: string;
  }): Promise<ShortCodeAvailability> => {
    const searchParams = new URLSearchParams();
    searchParams.append("shortCode", params.shortCode);
    if (params.excludeAlbumId) searchParams.append("excludeAlbumId", params.excludeAlbumId);
    
    return apiFetch<ShortCodeAvailability>(`albums/shortcodes/availability?${searchParams.toString()}`);
  },

  search: async (params?: {
    page?: number;
    limit?: number;
    ownerId?: string;
    shortCode?: string;
    frameId?: string;
    creator?: string;
    search?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(k, String(v));
        }
      });
    }
    const res = await apiFetch<{ data: AlbumSearchItem[]; meta: { pagination: { total: number } } }>(`albums/search?${searchParams.toString()}`);
    return { 
      data: res.data || [], 
      total: res.meta?.pagination?.total || 0,
      pagination: res.meta?.pagination
    };
  },

  getByShortCode: (shortCode: string) => {
    return apiFetch<AlbumDetail>(`albums/${shortCode}`);
  },

  getImages: async (albumId: string, page = 1, limit = 20) => {
    const res = await apiFetch<{ data: AlbumImageItem[]; meta: { pagination: { total: number } } }>(`albums/${albumId}/images?page=${page}&limit=${limit}`);
    return {
      data: res.data || [],
      total: res.meta?.pagination?.total || 0,
      pagination: res.meta?.pagination
    };
  },

  // Admin only
  replayImage: (albumId: string, imageId: string) => {
    return apiFetch<{ message: string; ingestionId: string }>(`albums/${albumId}/images`, {
      method: "POST",
      body: JSON.stringify({ imageId }),
    });
  },

  getImageDetail: (albumId: string, imageId: string) => {
    return apiFetch<AlbumImageDetail>(`albums/${albumId}/images/${imageId}`);
  },

  delete: (albumId: string) => {
    return apiFetch(`albums/${albumId}`, { method: "DELETE" });
  }
};
