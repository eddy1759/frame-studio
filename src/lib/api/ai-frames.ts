import { apiFetch } from "./client";
import { Frame } from "./frames";

export type AiFrameJobStatus = "queued" | "processing" | "completed" | "accepted" | "failed" | "cancelled" | "deleted";
export type AiFrameGenerationMode = "overlay" | "scene";

export interface UserAiFrameJobListItem {
  jobId: string;
  status: AiFrameJobStatus;
  prompt: string;
  aspectRatio: string;
  generationMode: AiFrameGenerationMode;
  latestIterationNumber: number;
  acceptedIterationId: string | null;
  createdAt: string;
  updatedAt: string;
  latestIteration: {
    id: string;
    iterationNumber: number;
    status: string;
    frameId: string | null;
    provider: string | null;
  } | null;
}

export interface AiFrameJobStatusResponse {
  jobId: string;
  status: AiFrameJobStatus;
  prompt: string;
  aspectRatio: string;
  generationMode: AiFrameGenerationMode;
  latestIterationNumber: number;
  acceptedIterationId: string | null;
  promotedFrameId: string | null;
  cancelRequestedAt: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  completedAt: string | null;
  acceptedAt: string | null;
  latestIteration: {
    id: string;
    iterationNumber: number;
    status: string;
    frameId: string | null;
    provider: string | null;
    modelVersion: string | null;
    scenePlacementStatus: "pending_annotation" | "ready" | null;
    errorCode: string | null;
    errorMessage: string | null;
    startedAt: string | null;
    completedAt: string | null;
  } | null;
}

export interface AiFrameJobResultResponse {
  jobId: string;
  status: string;
  generationMode: AiFrameGenerationMode;
  acceptedIterationId: string | null;
  promotedFrameId: string | null;
  scenePlacementStatus: "pending_annotation" | "ready" | null;
  iteration: {
    id: string;
    iterationNumber: number;
    status: string;
    provider: string | null;
    modelVersion: string | null;
    generationMs: number | null;
    completedAt: string | null;
  };
  frame: Frame;
}

export interface AiFrameIteration {
  id: string;
  iterationNumber: number;
  status: "queued" | "processing" | "completed" | "failed" | "cancelled" | "cleaned";
  feedback: string | null;
  provider: string | null;
  modelVersion: string | null;
  generationMs: number | null;
  frameId: string | null;
  thumbnailUrl: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  cleanedAt: string | null;
  createdAt: string;
}

export interface AiFramePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export const aiFramesApi = {
  createJob: (data: { prompt: string; aspectRatio: string; styleHint?: string; colorHint?: string }) => {
    return apiFetch<{ jobId: string; status: string; generationMode: string }>("ai-frames/generate", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  listJobs: (params?: Record<string, any>) => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          searchParams.append(k, String(v));
        }
      });
    }
    return apiFetch<{ data: UserAiFrameJobListItem[]; meta: { pagination: AiFramePagination } }>(`ai-frames/jobs?${searchParams.toString()}`);
  },

  regenerate: (jobId: string, feedback: string) => {
    return apiFetch<{ iterationId: string }>(`ai-frames/jobs/${jobId}/regenerate`, {
      method: "POST",
      body: JSON.stringify({ feedback }),
    });
  },

  accept: (jobId: string, iterationId: string) => {
    return apiFetch<{ message: string; frameId: string }>(`ai-frames/jobs/${jobId}/accept`, {
      method: "POST",
      body: JSON.stringify({ iterationId }),
    });
  },

  getStatus: (jobId: string) => {
    return apiFetch<AiFrameJobStatusResponse>(`ai-frames/jobs/${jobId}/status`);
  },

  getResult: (jobId: string) => {
    return apiFetch<AiFrameJobResultResponse>(`ai-frames/jobs/${jobId}/result`);
  },

  getIterations: (jobId: string) => {
    return apiFetch<AiFrameIteration[]>(`ai-frames/jobs/${jobId}/iterations`);
  },

  cancel: (jobId: string) => {
    return apiFetch<{ message: string }>(`ai-frames/jobs/${jobId}/cancel`, { method: "POST" });
  },

  updateMetadata: (jobId: string, data: { name?: string; description?: string }) => {
    return apiFetch<{ message: string }>(`ai-frames/jobs/${jobId}/metadata`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  delete: (jobId: string) => {
    return apiFetch(`ai-frames/jobs/${jobId}`, { method: 'DELETE' });
  },
};
