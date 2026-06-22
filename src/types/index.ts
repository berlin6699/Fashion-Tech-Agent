export type PlanId = "free" | "pro" | "studio";

export type LayoutModeId = "basic" | "moodboard" | "experimental";

export type ExportFormat = "idml" | "psd" | "pptx" | "pdf";

export interface User {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface HealthResponse {
  service: string;
  status: string;
  deerflow: {
    enabled: boolean;
    connected: boolean;
    base_url: string;
    skill_name?: string;
    skill_ready?: boolean;
  };
}

export interface Project {
  id: string;
  name: string;
  subtitle: string;
  mode: LayoutModeId;
  style: string;
  export_format?: ExportFormat;
  status: "draft" | "analyzed" | "generated" | "exported";
  created_at: string;
  updated_at: string;
}

export interface LayoutSuggestion {
  id: string;
  name: string;
  description: string;
  tags: string[];
}

export interface FontSuggestion {
  id: string;
  name: string;
  title_font: string;
  body_font: string;
  title_size: string;
  subtitle_size: string;
  body_size: string;
  tone: string;
}

export interface CreativeDirection {
  collection_title: string;
  concept_summary: string;
  audience: string;
  palette: string[];
  materials: string[];
  silhouette_family: string;
  signature_details: string[];
  image_language: string;
  continuity_key: string;
}

export interface WorkflowStagePlan {
  stage_id: string;
  title: string;
  objective: string;
  reference_ids: string[];
}

export interface AiAnalysisResult {
  analysis_id: string;
  keywords: string[];
  style_direction: string;
  mood: string;
  narrative: string;
  layout_suggestions: LayoutSuggestion[];
  font_suggestions: FontSuggestion[];
  creative_direction?: CreativeDirection;
  stage_plan?: WorkflowStagePlan[];
}

export interface LayoutSpread {
  index: number;
  stage_id?: string;
  title: string;
  preview_url: string;
  notes: string;
  prompt?: string;
  negative_prompt?: string;
  reference_ids?: string[];
  output_type?: string;
}

export interface LayoutResult {
  layout_id: string;
  project_id: string;
  title: string;
  spreads: LayoutSpread[];
  project_info: {
    mode: string;
    style: string;
    fonts: string;
    size: string;
    palette?: string;
    continuity_key?: string;
  };
}

export interface Template {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  tags: string[];
  preview_tone: string;
  page_count: number;
  usage_count: number;
  mode: LayoutModeId;
  description: string;
}

export interface ExportRecord {
  id: string;
  project_id: string;
  project_name: string;
  format: ExportFormat;
  status: "ready" | "expired" | "processing";
  file_url: string;
  file_size: string;
  spread_count: number;
  created_at: string;
  expires_at: string;
}

export interface UsageSummary {
  month_projects: number;
  month_exports: number;
  ai_calls: number;
  avg_duration_seconds: number;
  quota_used: number;
  quota_limit: number;
  monthly_trend: Array<{ month: string; projects: number; exports: number }>;
  format_breakdown: Array<{ format: ExportFormat; count: number }>;
  style_preference: Array<{ style: string; count: number }>;
  mode_distribution: Array<{ mode: string; percent: number }>;
}

export interface ProjectDraft {
  projectId?: string;
  mode?: LayoutModeId;
  templateId?: string;
  conceptText?: string;
  analysis?: AiAnalysisResult;
  layoutStyleId?: string;
  fontSchemeId?: string;
  layout?: LayoutResult;
  currentSpread?: number;
  exportFormat?: ExportFormat;
  exportRecord?: ExportRecord;
}

export type GenerationTypeId = "frontBack" | "details" | "process" | "techPack";

export type GenerationType =
  | "front_back_flat"
  | "detail_drawing"
  | "process_description"
  | "tech_pack";

export type TaskStatus =
  | "queued"
  | "analyzing"
  | "understanding"
  | "generating"
  | "completed"
  | "failed";

export type ResultTabId = "frontBack" | "details" | "process" | "fabric";

export interface GenerationTypeOption {
  id: GenerationTypeId;
  title: string;
  description: string;
  generation_type: GenerationType;
  skill_name: string;
}

export interface ProgressStep {
  id: number;
  title: string;
  description: string;
}

export interface ResultTab {
  id: ResultTabId;
  label: string;
}

export interface StyleInfoItem {
  label: string;
  value: string;
}

export interface HistoryTask {
  id: string;
  name: string;
  time: string;
  status: "完成" | "生成中";
  thumbnail: string;
}

export interface UploadResponse {
  file_id: string;
  filename?: string;
  image_url?: string;
  preview_url?: string;
  content_type?: string;
  size?: number;
  message?: string;
}

export interface CreateTaskResponse {
  task_id: string;
  status: TaskStatus;
  current_step?: number;
  progress?: number;
  message?: string;
}

export interface TaskStatusResponse {
  task_id: string;
  status: TaskStatus;
  current_step: number;
  progress: number;
  message?: string;
  error?: string;
}

export interface GenerationResult {
  title?: string;
  combined_image_url?: string;
  front_image_url?: string;
  back_image_url?: string;
  detail_image_urls?: string[];
  tech_pack_url?: string;
  generated_files?: string[];
  garment_type?: string;
  fit?: string;
  fabric?: string;
  style?: string;
  season?: string;
  technical_notes?: string[];
  process_description?: string;
  prompt?: string;
  negative_prompt?: string;
  completed_at?: string;
}

export interface TaskResultResponse extends Partial<GenerationResult> {
  task_id: string;
  status?: TaskStatus;
  result?: GenerationResult;
  message?: string;
}
