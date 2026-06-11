import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { Header } from "./components/Header";
import { HistoryTasks } from "./components/HistoryTasks";
import { ResultCanvas } from "./components/ResultCanvas";
import { ResultInfoPanel } from "./components/ResultInfoPanel";
import { Sidebar } from "./components/Sidebar";
import { TaskProgress } from "./components/TaskProgress";
import { UploadPanel } from "./components/UploadPanel";
import {
  fallbackGenerationResult,
  generationTypes,
  mockHoodiePreview,
} from "./data/mockData";
import {
  checkBackendHealth,
  getGenerationResult,
  getTaskStatus,
  resolveApiAssetUrl,
  startGenerationTask,
  uploadGarmentImage,
} from "./services/api";
import type {
  GenerationResult,
  GenerationTypeId,
  ResultTabId,
  TaskResultResponse,
  TaskStatus,
  TaskStatusResponse,
} from "./types";

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

type BackendStatus = "checking" | "online" | "offline";

const statusStepMap: Record<TaskStatus, number> = {
  queued: 1,
  analyzing: 1,
  understanding: 2,
  generating: 3,
  completed: 4,
  failed: 3,
};

function ToastViewport({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;

  const Icon =
    toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? XCircle : Info;
  const toneClass =
    toast.tone === "success"
      ? "bg-emerald-50 text-emerald-600"
      : toast.tone === "error"
        ? "bg-rose-50 text-rose-600"
        : "bg-brand-50 text-brand-600";

  return (
    <div className="pointer-events-none fixed right-6 top-20 z-50">
      <div className="flex min-w-[260px] items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-sm font-bold text-slate-800">{toast.message}</span>
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function normalizeStep(response: TaskStatusResponse) {
  const responseStep =
    typeof response.current_step === "number" && Number.isFinite(response.current_step)
      ? Math.round(response.current_step)
      : statusStepMap[response.status];

  return clamp(responseStep, 1, 4);
}

function normalizeProgress(response: TaskStatusResponse) {
  const progress =
    typeof response.progress === "number" && Number.isFinite(response.progress)
      ? response.progress
      : normalizeStep(response) * 25;

  return clamp(Math.round(progress), 0, 100);
}

function normalizeGenerationResult(response: TaskResultResponse): GenerationResult {
  if (response.result) return response.result;

  return {
    title: response.title,
    combined_image_url: response.combined_image_url,
    front_image_url: response.front_image_url,
    back_image_url: response.back_image_url,
    detail_image_urls: response.detail_image_urls,
    tech_pack_url: response.tech_pack_url,
    generated_files: response.generated_files,
    garment_type: response.garment_type,
    fit: response.fit,
    fabric: response.fabric,
    style: response.style,
    season: response.season,
    technical_notes: response.technical_notes,
    process_description: response.process_description,
    prompt: response.prompt,
    negative_prompt: response.negative_prompt,
    completed_at: response.completed_at,
  };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "未知错误";
}

function App() {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [selectedType, setSelectedType] = useState<GenerationTypeId>("frontBack");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(mockHoodiePreview);
  const [activeStep, setActiveStep] = useState(3);
  const [taskProgress, setTaskProgress] = useState(65);
  const [taskStatus, setTaskStatus] = useState<TaskStatus | "idle">("idle");
  const [activeTab, setActiveTab] = useState<ResultTabId>("frontBack");
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultReady, setResultReady] = useState(true);
  const [currentResult, setCurrentResult] = useState<GenerationResult>(
    fallbackGenerationResult,
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const uploadedObjectUrlRef = useRef<string | null>(null);
  const pollingTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastState["tone"] = "info") => {
    const id = Date.now();
    setToast({ id, message, tone });

    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2200);
  }, []);

  const clearPolling = useCallback(() => {
    if (pollingTimerRef.current !== null) {
      window.clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const runHealthCheck = async () => {
      try {
        await checkBackendHealth();
        if (mounted) {
          setBackendStatus("online");
        }
      } catch (error) {
        console.error("Backend health check failed:", getErrorMessage(error));
        if (mounted) {
          setBackendStatus("offline");
          showToast("后端连接失败", "error");
        }
      }
    };

    void runHealthCheck();

    return () => {
      mounted = false;
    };
  }, [showToast]);

  useEffect(() => {
    return () => {
      clearPolling();

      if (uploadedObjectUrlRef.current) {
        URL.revokeObjectURL(uploadedObjectUrlRef.current);
      }
    };
  }, [clearPolling]);

  const waitForTaskCompletion = useCallback(
    (taskId: string) =>
      new Promise<void>((resolve, reject) => {
        clearPolling();
        let requestInFlight = false;

        const finish = (callback: () => void) => {
          clearPolling();
          callback();
        };

        const poll = async () => {
          if (requestInFlight) return;
          requestInFlight = true;

          try {
            const statusResponse = await getTaskStatus(taskId);
            setTaskStatus(statusResponse.status);
            setActiveStep(normalizeStep(statusResponse));
            setTaskProgress(normalizeProgress(statusResponse));

            if (statusResponse.status === "completed") {
              finish(resolve);
              return;
            }

            if (statusResponse.status === "failed") {
              finish(() =>
                reject(
                  new Error(
                    statusResponse.error ||
                      statusResponse.message ||
                      "后端任务状态为 failed",
                  ),
                ),
              );
            }
          } catch (error) {
            finish(() => reject(error));
          } finally {
            requestInFlight = false;
          }
        };

        pollingTimerRef.current = window.setInterval(() => {
          void poll();
        }, 800);

        void poll();
      }),
    [clearPolling],
  );

  const handleFileSelect = (file: File) => {
    const nextPreviewUrl = URL.createObjectURL(file);

    if (uploadedObjectUrlRef.current) {
      URL.revokeObjectURL(uploadedObjectUrlRef.current);
    }

    uploadedObjectUrlRef.current = nextPreviewUrl;
    setSelectedFile(file);
    setPreviewUrl(nextPreviewUrl);
    showToast("图片已选择，开始生成时将上传后端", "success");
  };

  const handleStart = async () => {
    if (isGenerating) return;

    if (!selectedFile) {
      showToast("请先上传服装图片", "error");
      return;
    }

    const generationConfig =
      generationTypes.find((item) => item.id === selectedType) ?? generationTypes[0];

    clearPolling();
    setIsGenerating(true);
    setResultReady(false);
    setActiveTab("frontBack");
    setActiveStep(1);
    setTaskProgress(0);
    setTaskStatus("queued");

    let taskId = "";

    try {
      const uploadResponse = await uploadGarmentImage(selectedFile);

      if (!uploadResponse.file_id) {
        throw new Error("后端上传响应缺少 file_id");
      }

      try {
        const taskResponse = await startGenerationTask({
          file_id: uploadResponse.file_id,
          generation_type: generationConfig.generation_type,
          skill_name: generationConfig.skill_name,
        });

        if (!taskResponse.task_id) {
          throw new Error("后端任务响应缺少 task_id");
        }

        taskId = taskResponse.task_id;
        setTaskStatus(taskResponse.status);
        setActiveStep(clamp(taskResponse.current_step ?? statusStepMap[taskResponse.status], 1, 4));
        setTaskProgress(clamp(taskResponse.progress ?? 5, 0, 100));
      } catch (error) {
        console.error("Create task failed:", getErrorMessage(error));
        showToast("任务创建失败", "error");
        setIsGenerating(false);
        setResultReady(true);
        return;
      }
    } catch (error) {
      console.error("Upload failed:", getErrorMessage(error));
      showToast("图片上传失败", "error");
      setIsGenerating(false);
      setResultReady(true);
      return;
    }

    try {
      await waitForTaskCompletion(taskId);
    } catch (error) {
      console.error("Task execution failed:", getErrorMessage(error));
      showToast("任务执行失败", "error");
      setTaskStatus("failed");
      setIsGenerating(false);
      setResultReady(true);
      return;
    }

    try {
      const resultResponse = await getGenerationResult(taskId);
      setCurrentResult(normalizeGenerationResult(resultResponse));
      setTaskStatus("completed");
      setActiveStep(4);
      setTaskProgress(100);
      showToast("生成完成，结果已更新", "success");
    } catch (error) {
      console.error("Get result failed:", getErrorMessage(error));
      showToast("获取结果失败", "error");
    } finally {
      setIsGenerating(false);
      setResultReady(true);
    }
  };

  const getCurrentImageUrl = useCallback(() => {
    if (activeTab === "details" && currentResult.detail_image_urls?.[0]) {
      return resolveApiAssetUrl(currentResult.detail_image_urls[0]);
    }

    return resolveApiAssetUrl(currentResult.combined_image_url);
  }, [activeTab, currentResult]);

  const handleCopyPrompt = async (prompt: string) => {
    try {
      await navigator.clipboard?.writeText(prompt);
      showToast("已复制提示词", "success");
    } catch (error) {
      console.error("Copy prompt failed:", getErrorMessage(error));
      showToast("复制提示词失败", "error");
    }
  };

  const handleCopyCanvas = async () => {
    const imageUrl = getCurrentImageUrl();

    if (!imageUrl) {
      showToast("当前为本地占位画布，暂无后端图片链接", "info");
      return;
    }

    try {
      await navigator.clipboard?.writeText(imageUrl);
      showToast("已复制图片链接", "success");
    } catch (error) {
      console.error("Copy image URL failed:", getErrorMessage(error));
      showToast("复制图片链接失败", "error");
    }
  };

  const handleDownload = () => {
    const imageUrl = getCurrentImageUrl();

    if (!imageUrl) {
      showToast("暂无可下载图片", "info");
      return;
    }

    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = imageUrl.endsWith(".svg")
      ? "fashion-tech-agent-result.svg"
      : "fashion-tech-agent-result.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("图片下载已开始", "success");
  };

  const handleZoom = () => {
    const imageUrl = getCurrentImageUrl();

    if (!imageUrl) {
      showToast("当前为本地占位画布，暂无后端图片可放大", "info");
      return;
    }

    window.open(imageUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex h-screen min-h-[900px] flex-col overflow-hidden bg-slate-50">
      <Header backendStatus={backendStatus} />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="mx-auto max-w-[1480px]">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-normal text-slate-950">
                  服装技术图生成
                </h1>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  上传服装图片，AI 将为你生成专业的服装款式图和工艺说明。
                </p>
              </div>
              <div className="hidden rounded-full border border-brand-100 bg-white px-4 py-2 text-xs font-bold text-brand-700 shadow-sm 2xl:block">
                API Base: {resolveApiAssetUrl("/").replace(/\/$/, "")}
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[330px_minmax(560px,1fr)_320px]">
              <div className="xl:row-span-2">
                <UploadPanel
                  isGenerating={isGenerating}
                  previewUrl={previewUrl}
                  selectedFileName={selectedFile?.name}
                  selectedType={selectedType}
                  onFileSelect={handleFileSelect}
                  onNotice={showToast}
                  onStart={handleStart}
                  onTypeChange={setSelectedType}
                />
              </div>

              <div className="space-y-5">
                <TaskProgress
                  activeStep={activeStep}
                  isGenerating={isGenerating}
                  progress={taskProgress}
                  status={taskStatus}
                />
                <ResultCanvas
                  activeTab={activeTab}
                  isGenerating={isGenerating}
                  result={currentResult}
                  resultReady={resultReady}
                  onCopyCanvas={handleCopyCanvas}
                  onDownload={handleDownload}
                  onTabChange={setActiveTab}
                  onZoom={handleZoom}
                />
              </div>

              <ResultInfoPanel result={currentResult} onCopyPrompt={handleCopyPrompt} />

              <div className="xl:col-span-2 xl:col-start-2">
                <HistoryTasks />
              </div>
            </div>
          </div>
        </main>
      </div>
      <ToastViewport toast={toast} />
    </div>
  );
}

export default App;
