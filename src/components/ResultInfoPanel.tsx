import { Copy } from "lucide-react";
import { fallbackGenerationResult } from "../data/mockData";
import type { GenerationResult } from "../types";

interface ResultInfoPanelProps {
  result: GenerationResult | null;
  onCopyPrompt: (prompt: string) => void;
}

export function ResultInfoPanel({ result, onCopyPrompt }: ResultInfoPanelProps) {
  const displayResult = result ?? fallbackGenerationResult;
  const styleInfo = [
    { label: "品类", value: displayResult.garment_type ?? "待识别" },
    { label: "版型", value: displayResult.fit ?? "待识别" },
    { label: "面料", value: displayResult.fabric ?? "待识别" },
    { label: "风格", value: displayResult.style ?? "待识别" },
    { label: "季节", value: displayResult.season ?? "待识别" },
  ];
  const technicalNotes = displayResult.technical_notes?.length
    ? displayResult.technical_notes
    : ["暂无工艺要点"];
  const prompt = displayResult.prompt ?? "暂无生成提示词";
  const negativePrompt = displayResult.negative_prompt ?? "暂无 negative prompt";

  return (
    <aside className="space-y-4">
      <section className="card-shell p-5">
        <h2 className="text-sm font-bold text-slate-950">款式信息</h2>
        <div className="mt-4 space-y-3">
          {styleInfo.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-500">{item.label}</span>
              <span className="text-right text-sm font-bold text-slate-900">{item.value}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card-shell p-5">
        <h2 className="text-sm font-bold text-slate-950">工艺要点</h2>
        <ul className="mt-4 space-y-3">
          {technicalNotes.map((item) => (
            <li key={item} className="flex gap-3 text-sm font-semibold leading-6 text-slate-600">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-shell overflow-hidden">
        <div className="flex items-center justify-between border-b border-brand-100 bg-brand-50/70 px-5 py-4">
          <h2 className="text-sm font-bold text-brand-700">生成提示词 Prompt</h2>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-200 bg-white text-brand-600 transition hover:bg-brand-100"
            title="复制提示词"
            type="button"
            onClick={() => onCopyPrompt(prompt)}
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
        <p className="p-5 text-sm font-medium leading-7 text-slate-600">{prompt}</p>
        <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            Negative Prompt
          </p>
          <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
            {negativePrompt}
          </p>
        </div>
      </section>
    </aside>
  );
}
