import { TrendingUp, TrendingDown, Minus, Sparkles } from "lucide-react";

export default function ComparisonSection({ before, after }) {
  if (!before || !after) return null;
  const beforeById = Object.fromEntries((before.radar || []).map(r => [r.skill_id, r]));

  const rows = (after.radar || []).map(a => {
    const b = beforeById[a.skill_id] || {};
    const defaultSelf = b.self ?? 0;
    const newSelf = a.self ?? 0;
    const aiScore = a.ai ?? 0;
    const delta = Math.round((newSelf - defaultSelf) * 10) / 10;
    const gap = Math.round((aiScore - newSelf) * 10) / 10;
    return {
      skill_id: a.skill_id, name: a.skill_name,
      defaultSelf, newSelf, aiScore, delta, gap,
      rationale: a.rationale || "",
    };
  });

  const avgDelta = rows.length
    ? Math.round((rows.reduce((s, r) => s + r.delta, 0) / rows.length) * 10) / 10 : 0;
  const avgGap = rows.length
    ? Math.round((rows.reduce((s, r) => s + r.gap, 0) / rows.length) * 10) / 10 : 0;

  return (
    <section className="rounded-3xl p-8 md:p-10 fade-up relative overflow-hidden"
             data-testid="comparison-section"
             style={{
               background: "linear-gradient(135deg, #FFFFFF 0%, #F9F6F0 100%)",
               border: "1px solid var(--border)",
               boxShadow: "0 20px 60px -30px rgba(44, 76, 59, 0.15)",
             }}>
      {/* decorative corner blob */}
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full opacity-40 blur-3xl pointer-events-none"
           style={{ background: "radial-gradient(circle, #C86F5340 0%, transparent 70%)" }} />

      <div className="flex items-start justify-between mb-8 flex-wrap gap-4 relative">
        <div>
          <div className="label-eyebrow mb-2">Comparaison avant / après CV</div>
          <h2 className="text-3xl md:text-4xl font-display font-bold leading-tight"
              style={{ color: "var(--primary)" }}>
            Ce que votre CV change<br />à votre lecture RH.
          </h2>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          <StatPill label="Ajustement moyen" value={avgDelta}
                    hint="auto par défaut → auto validée" />
          <StatPill label="Regard IA vs vous" value={avgGap}
                    hint="ce que l'IA voit en plus (ou en moins)" accent />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-8 text-xs"
           style={{ color: "var(--text-secondary)" }}>
        <span className="flex items-center gap-2">
          <span className="inline-block w-8 h-1.5 rounded-full" style={{ background: "#B8B0A2" }} />
          Avant CV — auto par défaut
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block w-8 h-1.5 rounded-full" style={{ background: "var(--primary)" }} />
          Après CV — auto validée
        </span>
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
          Évaluation par l'IA
        </span>
      </div>

      <div className="space-y-5">
        {rows.map(r => (
          <SkillCompareRow key={r.skill_id} row={r} />
        ))}
      </div>

      <p className="mt-8 text-xs leading-relaxed max-w-3xl italic"
         style={{ color: "var(--text-secondary)" }}>
        L'évaluation IA n'est qu'un point de départ à un dialogue (charte art. 4).
        Elle ne saurait constituer une vérité absolue ni motiver une décision RH défavorable (art. 1 &amp; 5).
      </p>
    </section>
  );
}

const StatPill = ({ label, value, hint, accent }) => {
  const positive = value > 0, negative = value < 0;
  const Icon = positive ? TrendingUp : negative ? TrendingDown : Minus;
  const color = positive ? "var(--success)" : negative ? "var(--accent)" : "var(--text-secondary)";
  const bg = positive ? "#4A6B531f" : negative ? "#C86F531f" : "var(--surface-2)";
  return (
    <div className="px-4 py-3 rounded-2xl min-w-[180px]"
         style={{ background: bg, border: `1px solid ${accent ? "var(--accent)" : "var(--border)"}` }}>
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4" style={{ color }} />
        <span className="text-[10px] uppercase tracking-widest font-semibold"
              style={{ color: "var(--text-secondary)" }}>{label}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-display font-bold" style={{ color }}>
          {value > 0 ? "+" : ""}{value}
        </span>
        <span className="text-[10px]" style={{ color: "var(--text-secondary)" }}>{hint}</span>
      </div>
    </div>
  );
};

const SkillCompareRow = ({ row }) => {
  const { name, defaultSelf, newSelf, aiScore, delta, gap, skill_id } = row;
  const width = v => `${Math.max(3, (v / 5) * 100)}%`;
  const aiPos = `${(aiScore / 5) * 100}%`;
  const deltaColor = delta > 0 ? "var(--success)" : delta < 0 ? "var(--accent)" : "var(--text-secondary)";
  const deltaBg = delta > 0 ? "#4A6B531f" : delta < 0 ? "#C86F531f" : "var(--surface-2)";

  return (
    <div data-testid={`compare-row-${skill_id}`}
         className="grid grid-cols-12 gap-4 items-center py-3 border-b last:border-b-0"
         style={{ borderColor: "var(--border)" }}>
      <div className="col-span-12 md:col-span-3">
        <div className="text-sm font-semibold" style={{ color: "var(--primary)" }}>{name}</div>
        <div className="text-[10px] mt-0.5 italic line-clamp-1"
             style={{ color: "var(--text-secondary)" }} title={row.rationale}>
          {row.rationale}
        </div>
      </div>
      <div className="col-span-9 md:col-span-7 relative h-16">
        {/* scale ticks */}
        <div className="absolute inset-y-0 inset-x-0 flex pointer-events-none">
          {[1, 2, 3, 4, 5].map(v => (
            <div key={v} className="flex-1 border-l first:border-l-0 last:border-r"
                 style={{ borderColor: v === 3 ? "var(--border)" : "rgba(229, 224, 216, 0.5)" }} />
          ))}
        </div>
        {/* Default bar */}
        <div className="absolute top-2 h-3 rounded-full flex items-center px-2"
             style={{ width: width(defaultSelf), background: "#B8B0A2" }}>
          <span className="text-[9px] font-bold text-white/95">{defaultSelf}</span>
        </div>
        {/* New self bar */}
        <div className="absolute top-8 h-3 rounded-full flex items-center px-2 shadow-sm"
             style={{ width: width(newSelf), background: "var(--primary)" }}>
          <span className="text-[9px] font-bold text-white">{newSelf}</span>
        </div>
        {/* AI marker */}
        <div className="absolute top-0 bottom-0 flex flex-col items-center"
             style={{ left: aiPos, transform: "translateX(-50%)" }}>
          <div className="text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm mb-0.5"
               style={{ background: "var(--accent)", color: "white" }}>
            IA {aiScore}
          </div>
          <div className="w-0.5 flex-1 border-l-2 border-dashed"
               style={{ borderColor: "var(--accent)" }} />
        </div>
      </div>
      <div className="col-span-3 md:col-span-2 flex flex-col items-end gap-1">
        <span className="text-[10px] uppercase tracking-wider font-semibold"
              style={{ color: "var(--text-secondary)" }}>Écart auto</span>
        <span className="text-sm font-mono px-3 py-1 rounded-full font-bold"
              style={{ background: deltaBg, color: deltaColor }}>
          {delta > 0 ? "+" : ""}{delta}
        </span>
        {Math.abs(gap) >= 1 && (
          <span className="text-[9px] uppercase tracking-wider font-semibold mt-1"
                style={{ color: gap > 0 ? "var(--success)" : "var(--accent)" }}>
            {gap > 0 ? "↑ Force cachée" : "↓ Angle mort"}
          </span>
        )}
      </div>
    </div>
  );
};
