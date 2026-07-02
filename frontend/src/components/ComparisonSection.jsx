import { TrendingUp, TrendingDown, Minus } from "lucide-react";

/**
 * Shows before/after comparison per skill.
 * - before: default seed evaluation (radar array with self scores)
 * - after: CV-derived evaluation (radar array with self + ai)
 */
export default function ComparisonSection({ before, after }) {
  if (!before || !after) return null;
  const beforeById = Object.fromEntries((before.radar || []).map(r => [r.skill_id, r]));

  const rows = (after.radar || []).map(a => {
    const b = beforeById[a.skill_id] || {};
    const defaultSelf = b.self ?? 0;
    const newSelf = a.self ?? 0;
    const aiScore = a.ai ?? 0;
    const delta = Math.round((newSelf - defaultSelf) * 10) / 10;
    return {
      skill_id: a.skill_id,
      name: a.skill_name,
      defaultSelf,
      newSelf,
      aiScore,
      delta,
    };
  });

  const avgDelta = rows.length
    ? Math.round((rows.reduce((s, r) => s + r.delta, 0) / rows.length) * 10) / 10
    : 0;

  return (
    <section className="surface-card p-6 md:p-8 fade-up" data-testid="comparison-section">
      <div className="flex items-baseline justify-between mb-5 flex-wrap gap-2">
        <div>
          <div className="label-eyebrow mb-1">Comparaison avant / après CV</div>
          <h2 className="text-2xl font-display font-semibold" style={{ color: "var(--primary)" }}>
            Ce que votre CV change à votre lecture RH.
          </h2>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
             style={{
               background: avgDelta > 0 ? "#4A6B5322"
                        : avgDelta < 0 ? "#C86F5322"
                        : "var(--surface-2)",
               color: avgDelta > 0 ? "var(--success)"
                     : avgDelta < 0 ? "var(--accent)"
                     : "var(--text-secondary)",
             }}>
          {avgDelta > 0 ? <TrendingUp className="w-3.5 h-3.5" />
           : avgDelta < 0 ? <TrendingDown className="w-3.5 h-3.5" />
           : <Minus className="w-3.5 h-3.5" />}
          Écart moyen : {avgDelta > 0 ? "+" : ""}{avgDelta}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-4 text-[11px]"
           style={{ color: "var(--text-secondary)" }}>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ background: "#B8B0A2" }} />
          Avant CV (auto par défaut)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ background: "#2C4C3B" }} />
          Après CV (auto validée)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border-2 border-dashed" style={{ borderColor: "#C86F53" }} />
          Évaluation par l'IA
        </span>
      </div>

      <div className="space-y-3">
        {rows.map(r => (
          <div key={r.skill_id} className="grid grid-cols-12 items-center gap-3 py-1"
               data-testid={`compare-row-${r.skill_id}`}>
            <div className="col-span-3 text-sm font-medium truncate"
                 style={{ color: "var(--text-primary)" }} title={r.name}>
              {r.name}
            </div>
            <div className="col-span-8 relative h-8">
              {/* scale ticks */}
              <div className="absolute inset-0 flex">
                {[1, 2, 3, 4, 5].map(v => (
                  <div key={v} className="flex-1 border-l first:border-l-0"
                       style={{ borderColor: "var(--border)" }} />
                ))}
              </div>
              {/* before bar (grey) */}
              <div className="absolute top-1 h-2 rounded-full"
                   style={{
                     width: `${(r.defaultSelf / 5) * 100}%`,
                     background: "#B8B0A2",
                   }} />
              {/* after bar (primary) */}
              <div className="absolute top-4 h-2 rounded-full"
                   style={{
                     width: `${(r.newSelf / 5) * 100}%`,
                     background: "var(--primary)",
                   }} />
              {/* AI marker */}
              <div className="absolute top-0 h-8 w-0.5 border-l-2 border-dashed"
                   style={{
                     left: `${(r.aiScore / 5) * 100}%`,
                     borderColor: "var(--accent)",
                   }} title={`IA : ${r.aiScore}/5`} />
              <div className="absolute -top-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded"
                   style={{
                     left: `calc(${(r.aiScore / 5) * 100}% - 12px)`,
                     background: "var(--accent)",
                     color: "white",
                   }}>
                IA
              </div>
            </div>
            <div className="col-span-1 text-right">
              <span className="text-xs font-mono px-2 py-1 rounded"
                    style={{
                      background: r.delta > 0 ? "#4A6B5322"
                               : r.delta < 0 ? "#C86F5322"
                               : "var(--surface-2)",
                      color: r.delta > 0 ? "var(--success)"
                            : r.delta < 0 ? "var(--accent)"
                            : "var(--text-secondary)",
                    }}>
                {r.delta > 0 ? "+" : ""}{r.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-[11px] leading-snug"
         style={{ color: "var(--text-secondary)" }}>
        L'évaluation IA n'est qu'un point de départ à un dialogue (charte art. 4). Elle ne saurait
        constituer une vérité absolue ni motiver une décision RH défavorable (art. 1 &amp; 5).
      </p>
    </section>
  );
}
