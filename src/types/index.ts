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

export interface HealthResponse {
  status: string;
  service?: string;
  version?: string;
  message?: string;
  deerflow?: {
    enabled: boolean;
    base_url: string;
    connected: boolean;
  };
  mock?: boolean;
}
