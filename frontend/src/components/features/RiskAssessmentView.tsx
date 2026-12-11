import { cn } from "@/lib/utils";
import type { RiskAssessment, RiskLevel } from "@/types/api";

const levelLabels: Record<RiskLevel, string> = {
  low: "Низкий риск",
  medium: "Средний риск",
  high: "Высокий риск",
  insufficient: "Недостаточно данных для оценки",
};

const overallStyles: Record<RiskLevel, string> = {
  low: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  medium: "bg-amber-50 text-amber-800 ring-amber-600/20",
  high: "bg-red-50 text-red-800 ring-red-600/20",
  insufficient: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

const blockStyles: Record<RiskLevel, string> = {
  low: "border-emerald-200 bg-emerald-50/60 text-emerald-900",
  medium: "border-amber-200 bg-amber-50/70 text-amber-900",
  high: "border-red-200 bg-red-50/70 text-red-900",
  insufficient: "border-slate-200 bg-slate-50 text-slate-700",
};

const dotStyles: Record<RiskLevel, string> = {
  low: "bg-emerald-500",
  medium: "bg-amber-500",
  high: "bg-red-500",
  insufficient: "bg-slate-400",
};

const questionRanges: Record<string, string> = {
  symptoms: "Вопросы 1–11",
  eating: "Вопросы 12–17",
  weight: "Вопросы 18–22",
  daily_life: "Вопросы 23–24",
};

export function RiskAssessmentView({
  risk,
  className,
}: {
  risk: RiskAssessment;
  className?: string;
}) {
  return (
    <section className={cn("card p-5 sm:p-6", className)} aria-labelledby="risk-assessment-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            Автоматическая оценка
          </p>
          <h2 id="risk-assessment-title" className="mt-1 text-lg font-bold text-navy">
            Предварительный уровень риска
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Риск развития гастроинтестинальных осложнений по ответам на вопросы 1–24
          </p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ring-1 ring-inset",
            overallStyles[risk.level],
          )}
        >
          <span
            className={cn("h-2.5 w-2.5 rounded-full", dotStyles[risk.level])}
            aria-hidden="true"
          />
          {levelLabels[risk.level]}
        </span>
      </div>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2" aria-label="Уровни риска по блокам">
        {risk.blocks.map((block) => (
          <li key={block.key} className={cn("rounded-xl border p-4", blockStyles[block.level])}>
            <div className="flex items-start gap-3">
              <span
                className={cn("mt-1 h-3 w-3 shrink-0 rounded-full", dotStyles[block.level])}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs opacity-70">{questionRanges[block.key]}</p>
                <h3 className="mt-1 text-sm font-semibold leading-5">{block.title}</h3>
                <p className="mt-2 text-sm font-bold">{levelLabels[block.level]}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {risk.notices.length > 0 && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <h3 className="text-sm font-bold text-amber-950">Уточнения для врача</h3>
          <ul className="mt-3 space-y-3">
            {risk.notices.map((notice) => (
              <li key={notice.question_key} className="text-sm leading-6 text-amber-950">
                <p className="font-medium">{notice.message}</p>
                <p className="mt-1 text-amber-800">
                  <span className="font-semibold">{notice.detail_label} </span>
                  {notice.detail || "Не указано"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-400">
        Красные флаги не изменяют эту категорию и показываются отдельно. Исходные оценки по каждому
        вопросу доступны в полной анкете.
      </p>
    </section>
  );
}
