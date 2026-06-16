import type {
  AiAnalysisResult,
  AuthResponse,
  ExportFormat,
  ExportRecord,
  HealthResponse,
  LayoutModeId,
  LayoutResult,
  Project,
  Template,
  UsageSummary,
  User,
} from "../types";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ??
  (import.meta.env.PROD ? "" : "http://localhost:8000");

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

function jsonInit(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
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

export function checkBackendHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return requestJson<AuthResponse>("/api/auth/login", jsonInit("POST", { email, password }));
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  return requestJson<AuthResponse>(
    "/api/auth/register",
    jsonInit("POST", { name, email, password }),
  );
}

export function getCurrentUser(): Promise<User> {
  return requestJson<User>("/api/auth/me");
}

export function listProjects(): Promise<Project[]> {
  return requestJson<Project[]>("/api/projects");
}

export function createProject(payload: {
  name: string;
  subtitle?: string;
  mode: LayoutModeId;
  template_id?: string;
}): Promise<Project> {
  return requestJson<Project>("/api/projects", jsonInit("POST", payload));
}

export function getProject(projectId: string): Promise<Project> {
  return requestJson<Project>(`/api/projects/${encodeURIComponent(projectId)}`);
}

export function analyzeProject(
  projectId: string,
  payload: {
    concept_text: string;
    mode: LayoutModeId;
    template_id?: string;
  },
): Promise<AiAnalysisResult> {
  return requestJson<AiAnalysisResult>(
    `/api/projects/${encodeURIComponent(projectId)}/analyze`,
    jsonInit("POST", payload),
  );
}

export function generateLayout(
  projectId: string,
  payload: {
    analysis_id: string;
    layout_style_id: string;
    font_scheme_id: string;
  },
): Promise<LayoutResult> {
  return requestJson<LayoutResult>(
    `/api/projects/${encodeURIComponent(projectId)}/generate-layout`,
    jsonInit("POST", payload),
  );
}

export function listTemplates(category?: string): Promise<Template[]> {
  const search = category && category !== "全部" ? `?category=${encodeURIComponent(category)}` : "";
  return requestJson<Template[]>(`/api/templates${search}`);
}

export function getTemplate(templateId: string): Promise<Template> {
  return requestJson<Template>(`/api/templates/${encodeURIComponent(templateId)}`);
}

export function createExport(
  projectId: string,
  payload: {
    layout_id: string;
    format: ExportFormat;
  },
): Promise<ExportRecord> {
  return requestJson<ExportRecord>(
    `/api/projects/${encodeURIComponent(projectId)}/exports`,
    jsonInit("POST", payload),
  );
}

export function listExports(): Promise<ExportRecord[]> {
  return requestJson<ExportRecord[]>("/api/exports");
}

export function getExport(exportId: string): Promise<ExportRecord> {
  return requestJson<ExportRecord>(`/api/exports/${encodeURIComponent(exportId)}`);
}

export function getUsageSummary(): Promise<UsageSummary> {
  return requestJson<UsageSummary>("/api/usage/summary");
}
