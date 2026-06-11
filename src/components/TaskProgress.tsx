import { Check } from "lucide-react";
import { progressSteps } from "../data/mockData";
import type { TaskStatus } from "../types";

interface TaskProgressProps {
  activeStep: number;
  progress: number;
  status?: TaskStatus | "idle";
  isGenerating: boolean;
}

export function TaskProgress({
  activeStep,
  progress,
  status = "idle",
  isGenerating,
}: TaskProgressProps) {
  const normalizedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const caption =
    status === "failed"
      ? "任务执行失败，请检查后端日志或重试"
      : isGenerating
        ? "后端正在执行图像理解、版型分析与技术图生成"
        : "当前停留在技术图生成阶段";

  return (
    <section className="card-shell p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-950">3. 任务进度</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">{caption}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            activeStep >= 4
              ? "bg-emerald-50 text-emerald-600"
              : status === "failed"
                ? "bg-rose-50 text-rose-600"
                : "bg-brand-50 text-brand-700"
          }`}
        >
          {status === "failed" ? "失败" : activeStep >= 4 ? "已完成" : `第 ${activeStep} 步`}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-indigo-500 transition-all duration-500"
          style={{ width: `${normalizedProgress}%` }}
        />
      </div>
      <div className="mt-2 text-right text-xs font-bold text-slate-500">
        {normalizedProgress}%
      </div>

      <div className="mt-5 grid grid-cols-4 gap-3">
        {progressSteps.map((step) => {
          const completed = activeStep > step.id;
          const current = activeStep === step.id;

          return (
            <div key={step.id} className="relative">
              {step.id < progressSteps.length ? (
                <span
                  className={`absolute left-[34px] right-[-14px] top-4 h-0.5 ${
                    activeStep > step.id ? "bg-brand-500" : "bg-slate-200"
                  }`}
                />
              ) : null}
              <div className="relative z-10 flex items-start gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    completed
                      ? "bg-brand-500 text-white"
                      : current
                        ? "bg-gradient-to-br from-brand-600 to-indigo-500 text-white shadow-soft"
                        : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {completed ? <Check className="h-4 w-4" /> : step.id}
                </span>
                <span className="min-w-0 pr-2">
                  <span
                    className={`block text-sm font-bold ${
                      completed || current ? "text-slate-950" : "text-slate-400"
                    }`}
                  >
                    {step.title}
                  </span>
                  <span className="mt-1 block text-xs font-medium leading-5 text-slate-500">
                    {step.description}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
