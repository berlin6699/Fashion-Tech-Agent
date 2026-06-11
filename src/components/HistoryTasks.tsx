import { Clock3 } from "lucide-react";
import { historyTasks } from "../data/mockData";

export function HistoryTasks() {
  return (
    <section className="card-shell p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-950">历史任务</h2>
        <button className="text-sm font-bold text-brand-600 hover:text-brand-700" type="button">
          查看全部
        </button>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-4">
        {historyTasks.map((task) => (
          <article
            key={task.id}
            className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-brand-200 hover:shadow-soft"
          >
            <img
              alt={task.name}
              className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
              src={task.thumbnail}
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">{task.name}</h3>
              <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Clock3 className="h-3.5 w-3.5" />
                <span className="truncate">{task.time}</span>
              </div>
              <span className="mt-3 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-600">
                {task.status}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
