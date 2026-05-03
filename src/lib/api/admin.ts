import { apiFetch } from "./client";
import { AiFramePagination, AiFrameJobStatus, AiFrameGenerationMode } from "./ai-frames";

export interface SystemImageStats {
  totalImages: number;
  totalSize: number;
  processingCount: number;
  failedCount: number;
}

export interface OrphanedSession {
  id: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  status: string;
  createdAt: string;
}

export interface AdminAiFrameJobListItem {
  jobId: string;
  userId: string;
  status: AiFrameJobStatus;
  prompt: string;
  generationMode: AiFrameGenerationMode;
  latestIterationNumber: number;
  acceptedIterationId: string | null;
  promotedFrameId: string | null;
  createdAt: string;
  updatedAt: string;
}

export const adminApi = {
  // ── Admin Frames ──
  createFrame: (data: {
    name: string; description?: string;
    isPremium?: boolean; price?: number; currency?: string;
    width: number; height: number;
    aspectRatio: string; orientation: string;
    categoryIds?: string[]; tagNames?: string[];
    metadata?: any;
  }) => apiFetch("admin/frames", { method: "POST", body: JSON.stringify(data) }),

  updateFrame: (id: string, data: {
    name?: string; description?: string;
    isPremium?: boolean; price?: number; currency?: string;
    width?: number; height?: number;
    aspectRatio?: string; orientation?: string;
    categoryIds?: string[]; tagNames?: string[];
    metadata?: any;
  }) =>
    apiFetch(`admin/frames/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteFrame: (id: string) =>
    apiFetch(`admin/frames/${id}`, { method: "DELETE" }),

  uploadFrameAssets: (id: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch(`admin/frames/${id}/assets`, { method: "POST", body: formData });
  },

  // ── Admin Categories ──
  listCategories: () =>
    apiFetch<{ id: string; name: string; slug: string; description?: string }[]>("admin/frames/categories"),

  createCategory: (data: { name: string; slug?: string; description?: string }) =>
    apiFetch("admin/frames/categories", { method: "POST", body: JSON.stringify(data) }),

  updateCategory: (id: string, data: { name?: string; slug?: string; description?: string }) =>
    apiFetch(`admin/frames/categories/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteCategory: (id: string) =>
    apiFetch(`admin/frames/categories/${id}`, { method: "DELETE" }),

  // ── Admin Tags ──
  listTags: () =>
    apiFetch<{ id: string; name: string }[]>("admin/frames/tags"),

  createTag: (data: { name: string }) =>
    apiFetch("admin/frames/tags", { method: "POST", body: JSON.stringify(data) }),

  updateTag: (id: string, data: { name?: string }) =>
    apiFetch(`admin/frames/tags/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteTag: (id: string) =>
    apiFetch(`admin/frames/tags/${id}`, { method: "DELETE" }),

  // ── Admin Images ──
  getImageStats: () => apiFetch<SystemImageStats>("admin/images/stats"),

  reprocessImage: (id: string) =>
    apiFetch(`admin/images/${id}/reprocess`, { method: "POST" }),

  hardDeleteImage: (id: string) =>
    apiFetch(`admin/images/${id}/hard`, { method: "DELETE" }),

  getOrphanedImages: () =>
    apiFetch<OrphanedSession[]>("admin/images/orphaned"),

  triggerImageCleanup: () =>
    apiFetch<{ message: string }>("admin/images/cleanup", { method: "POST" }),

  // ── Admin AI Frames ──
  listAiJobs: (params?: Record<string, unknown>) => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(k, String(v));
        }
      });
    }
    return apiFetch<{ data: AdminAiFrameJobListItem[]; meta: { pagination: AiFramePagination } }>(`admin/ai-frames/jobs?${searchParams.toString()}`);
  },

  generateSceneAiJob: (data: {
    prompt: string;
    aspectRatio: string;
    styleHint?: string;
    colorHint?: string;
  }) => apiFetch<{
    jobId: string;
    status: string;
    generationMode: "scene";
    iterationId: string;
    iterationNumber: number;
  }>("admin/ai-frames/generate-scene", {
    method: "POST",
    body: JSON.stringify(data),
  }),

  updateScenePlacement: (jobId: string, data: {
    corners: {
      topLeft: { x: number; y: number };
      topRight: { x: number; y: number };
      bottomRight: { x: number; y: number };
      bottomLeft: { x: number; y: number };
    };
  }) => apiFetch<{
    jobId: string;
    frameId: string;
    generationMode: "scene";
    scenePlacementStatus: "ready";
    message: string;
  }>(`admin/ai-frames/jobs/${jobId}/scene-placement`, {
    method: "PATCH",
    body: JSON.stringify(data),
  }),

  retryAiJob: (jobId: string) =>
    apiFetch(`admin/ai-frames/jobs/${jobId}/retry`, { method: "POST" }),

  promoteAiJob: (jobId: string) =>
    apiFetch<{ jobId: string; promotedFrameId: string; generationMode: "overlay" | "scene" }>(`admin/ai-frames/jobs/${jobId}/promote`, { method: "POST" }),

  hardDeleteAiJob: (jobId: string) =>
    apiFetch(`admin/ai-frames/jobs/${jobId}/hard`, { method: "DELETE" }),
};
