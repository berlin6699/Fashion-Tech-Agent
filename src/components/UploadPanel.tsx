import type { ChangeEvent, DragEvent } from "react";
import {
  CircleDot,
  CloudUpload,
  FileText,
  ImagePlus,
  LoaderCircle,
  Package,
  Scissors,
  Sparkles,
} from "lucide-react";
import { generationTypes } from "../data/mockData";
import type { GenerationTypeId } from "../types";

interface UploadPanelProps {
  selectedType: GenerationTypeId;
  previewUrl: string;
  selectedFileName?: string;
  isGenerating: boolean;
  onFileSelect: (file: File) => void;
  onTypeChange: (type: GenerationTypeId) => void;
  onStart: () => void;
  onNotice: (message: string) => void;
}

const typeIcons = {
  frontBack: ImagePlus,
  details: Scissors,
  process: FileText,
  techPack: Package,
};

const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxSize = 20 * 1024 * 1024;

export function UploadPanel({
  selectedType,
  previewUrl,
  selectedFileName,
  isGenerating,
  onFileSelect,
  onTypeChange,
  onStart,
  onNotice,
}: UploadPanelProps) {
  const handleFile = (file?: File) => {
    if (!file) return;

    if (!acceptedTypes.includes(file.type)) {
      onNotice("请上传 JPG / PNG / WEBP 图片");
      return;
    }

    if (file.size > maxSize) {
      onNotice("图片大小不能超过 20MB");
      return;
    }

    onFileSelect(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    handleFile(event.dataTransfer.files?.[0]);
  };

  return (
    <section className="card-shell flex min-h-[716px] flex-col p-4">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-950">1. 上传服装图片</h2>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            本地预览
          </span>
        </div>

        <label
          className="mt-4 flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-3 transition hover:border-brand-300 hover:bg-brand-50/60"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
        >
          <input
            accept=".jpg,.jpeg,.png,.webp"
            className="sr-only"
            type="file"
            onChange={handleInputChange}
          />
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img
              alt="服装图片预览"
              className="h-full w-full object-cover"
              src={previewUrl}
            />
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
              <CloudUpload className="h-4 w-4 text-brand-500" />
              {selectedFileName ?? "拖拽或点击上传"}
            </div>
          </div>
        </label>

        <p className="mt-3 text-center text-xs font-medium text-slate-500">
          支持 JPG / PNG / WEBP，最大 20MB
        </p>
      </div>

      <div className="mt-6">
        <h2 className="text-sm font-bold text-slate-950">2. 选择生成类型</h2>
        <div className="mt-3 space-y-3">
          {generationTypes.map((item) => {
            const Icon = typeIcons[item.id];
            const active = selectedType === item.id;

            return (
              <button
                key={item.id}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-brand-500 bg-brand-50 shadow-soft"
                    : "border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50"
                }`}
                type="button"
                onClick={() => onTypeChange(item.id)}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {active ? <CircleDot className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <span>
                  <span
                    className={`block text-sm font-bold ${
                      active ? "text-brand-700" : "text-slate-800"
                    }`}
                  >
                    {item.title}
                  </span>
                  <span className="mt-1 block text-xs font-medium text-slate-500">
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        className="mt-auto flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 via-violet-500 to-indigo-500 text-sm font-bold text-white shadow-soft transition hover:translate-y-[-1px] disabled:cursor-not-allowed disabled:opacity-80"
        disabled={isGenerating}
        type="button"
        onClick={onStart}
      >
        {isGenerating ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        {isGenerating ? "生成中..." : "开始生成"}
      </button>
    </section>
  );
}
