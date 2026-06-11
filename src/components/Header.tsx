import { Bell, ChevronDown, CircleHelp, Shirt, Sparkles } from "lucide-react";

interface HeaderProps {
  backendStatus: "checking" | "online" | "offline";
}

export function Header({ backendStatus }: HeaderProps) {
  const statusConfig = {
    checking: {
      dot: "bg-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,0.16)]",
      text: "正在检测后端",
    },
    online: {
      dot: "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]",
      text: "Backend / DeerFlow Mock 运行中",
    },
    offline: {
      dot: "bg-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.14)]",
      text: "后端未连接",
    },
  }[backendStatus];

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-6 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-500 text-white shadow-soft">
          <Shirt className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold tracking-normal text-ink-950">
              Fashion Tech Agent
            </h1>
            <Sparkles className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            AI 服装技术图生成平台
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 lg:flex">
          <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
          {statusConfig.text}
        </div>

        <button
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
          type="button"
          title="帮助"
        >
          <CircleHelp className="h-4 w-4" />
        </button>
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
          type="button"
          title="通知"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 text-sm font-semibold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50"
          type="button"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-brand-500 text-xs font-bold text-white">
            D
          </span>
          <span>Designer</span>
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </button>
      </div>
    </header>
  );
}
