import type {
  CreateTaskResponse,
  HealthResponse,
  TaskResultResponse,
  TaskStatusResponse,
  UploadResponse,
} from "../types";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

interface StartTaskParams {
  file_id: string;
  generation_type: string;
  skill_name: string;
  user_prompt?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload)) return null;

  const detail = payload.detail;
  const message = payload.message;
  const error = payload.error;

  if (typeof detail === "string") return detail;
  if (typeof message === "string") return message;
  if (typeof error === "string") return error;

  return null;
}

async function readResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as unknown;

    if (!response.ok) {
      throw new Error(getErrorMessage(payload) ?? `请求失败：${response.status}`);
    }

    return payload as T;
  }

  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || `请求失败：${response.status}`);
  }

  return text as T;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  return readResponse<T>(response);
}

export function resolveApiAssetUrl(url?: string | null): string {
  if (!url) return "";

  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }

  return `${API_BASE_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

export async function uploadGarmentImage(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return requestJson<UploadResponse>("/api/upload", {
    method: "POST",
    body: formData,
  });
}

export async function startGenerationTask(
  params: StartTaskParams,
): Promise<CreateTaskResponse> {
  return requestJson<CreateTaskResponse>("/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
}

export async function getTaskStatus(taskId: string): Promise<TaskStatusResponse> {
  return requestJson<TaskStatusResponse>(`/api/tasks/${encodeURIComponent(taskId)}`);
}

export async function getGenerationResult(taskId: string): Promise<TaskResultResponse> {
  return requestJson<TaskResultResponse>(
    `/api/tasks/${encodeURIComponent(taskId)}/result`,
  );
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}
