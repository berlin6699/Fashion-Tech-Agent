import {
  Activity,
  Images,
  LayoutDashboard,
  Palette,
  Plus,
  Puzzle,
  Ruler,
  Settings,
} from "lucide-react";

const navItems = [
  { label: "任务中心", icon: LayoutDashboard, active: true },
  { label: "我的作品", icon: Images },
  { label: "模板 / 技能 Skill", icon: Puzzle },
  { label: "面料库", icon: Palette },
  { label: "版型库", icon: Ruler },
  { label: "设置", icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-slate-200/80 bg-white/75 px-5 py-5 backdrop-blur-xl">
      <button
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-500 text-sm font-semibold text-white shadow-soft transition hover:translate-y-[-1px] hover:shadow-lg"
        type="button"
      >
        <Plus className="h-4 w-4" />
        新建任务
      </button>

      <nav className="mt-6 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
                item.active
                  ? "bg-brand-50 text-brand-700 shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
              }`}
              type="button"
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">DeerFlow Agent</p>
            <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              运行中
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
          v2.0.6
        </div>
      </div>
    </aside>
  );
}
