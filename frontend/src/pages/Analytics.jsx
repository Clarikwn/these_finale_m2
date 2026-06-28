import { useEffect, useState } from "react";
import { getAnalytics } from "@/lib/api";
import {
  BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import { Users, ClipboardCheck, Award, Sprout } from "lucide-react";

const heatColor = (v) => {
  if (v == null) return "#F2EFEB";
  const intensity = Math.max(0, Math.min(1, (v - 2.5) / 2.5));
  // interpolate from #F2EFEB to #2C4C3B
  const r = Math.round(242 + (44 - 242) * intensity);
  const g = Math.round(239 + (76 - 239) * intensity);
  const b = Math.round(235 + (59 - 235) * intensity);
  return `rgb(${r},${g},${b})`;
};
const textColor = (v) => v >= 4 ? "#fff" : "#1A1A1A";

export default function Analytics() {
  const [data, setData] = useState(null);
  useEffect(() => { getAnalytics().then(setData); }, []);
  if (!data) return <div className="max-w-7xl mx-auto px-6 py-16 text-center"
                          style={{ color: "var(--text-secondary)" }}>Chargement…</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="fade-up">
        <div className="label-eyebrow mb-2">Cartographie soft-skills</div>
        <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
          La voix de toute la DRH, en un coup d'œil.
        </h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--text-secondary)" }}>
          Pilotez le développement des soft-skills à l'échelle de l'entreprise et détectez les signaux faibles par direction.
        </p>
      </header>

      {/* KPI tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-5 fade-up" style={{ animationDelay: "0.05s" }}>
        <Kpi icon={<Users />} label="Collaborateurs cadres" value={data.total_collaborators} color="#2C4C3B" />
        <Kpi icon={<ClipboardCheck />} label="Évaluations complétées" value={data.evaluations_completed} color="#5B7B7A" />
        <Kpi icon={<Award />} label="Kudos ce mois-ci" value={data.kudos_this_month} color="#C86F53" />
        <Kpi icon={<Sprout />} label="Plans actifs" value={data.dev_plans_active} color="#4A6B53" />
      </section>

      {/* Heatmap */}
      <section className="surface-card p-6 md:p-8 fade-up" style={{ animationDelay: "0.1s" }}>
        <div className="flex items-baseline justify-between mb-5 flex-wrap gap-2">
          <h2 className="text-2xl font-display font-semibold" style={{ color: "var(--primary)" }}>
            Heatmap par direction
          </h2>
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
            <span>Faible</span>
            <div className="flex">
              {[2.5, 3, 3.5, 4, 4.5, 5].map(v =>
                <div key={v} className="w-6 h-3" style={{ background: heatColor(v) }} />)}
            </div>
            <span>Exemplaire</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[800px]" data-testid="heatmap">
            <div className="grid" style={{ gridTemplateColumns: `200px repeat(${data.skills.length}, 1fr)`, gap: "8px" }}>
              <div />
              {data.skills.map(s => (
                <div key={s.id} className="text-[11px] font-semibold text-center px-1 py-2"
                     style={{ color: "var(--text-secondary)" }}>
                  {s.name}
                </div>
              ))}
              {data.departments.map(dep => (
                <DepartmentRow key={dep.department} dep={dep} skills={data.skills} />
              ))}
              {/* Company average row */}
              <div className="text-sm font-semibold flex items-center pl-2 pt-3"
                   style={{ color: "var(--primary)" }}>Moyenne entreprise</div>
              {data.skills.map(s => (
                <div key={s.id} className="hm-cell mt-3"
                     style={{ background: "var(--surface-2)", border: "1px dashed var(--border)" }}>
                  {data.company_avg[s.id]}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Distribution + campaigns */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 fade-up" style={{ animationDelay: "0.15s" }}>
        <div className="surface-card p-6">
          <h2 className="text-xl font-display font-semibold mb-4" style={{ color: "var(--primary)" }}>
            Distribution des cadres
          </h2>
          <div className="h-[260px]">
            <ResponsiveContainer>
              <BarChart data={data.distribution} layout="vertical" margin={{ left: 50 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#888" />
                <YAxis type="category" dataKey="bucket" tick={{ fontSize: 11 }} stroke="#888" width={140} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E5E0D8" }} />
                <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                  {data.distribution.map((_, i) =>
                    <Cell key={i} fill={["#DDA77B", "#5B7B7A", "#4A6B53", "#2C4C3B"][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-6">
          <h2 className="text-xl font-display font-semibold mb-4" style={{ color: "var(--primary)" }}>
            Campagnes en cours
          </h2>
          <div className="space-y-4">
            {data.campaigns.map(c => (
              <div key={c.id} className="border-b last:border-0 pb-4 last:pb-0"
                   style={{ borderColor: "var(--border)" }}
                   data-testid={`campaign-${c.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-sm" style={{ color: "var(--text-primary)" }}>{c.title}</div>
                    <div className="text-[11px] mt-0.5" style={{ color: "var(--text-secondary)" }}>
                      {c.start} → {c.end} · {c.completed}/{c.participants} participants
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-1 rounded-full uppercase tracking-wider"
                        style={{
                          background: c.status === "En cours" ? "var(--success)"
                                     : c.status === "Planifiée" ? "var(--warning)" : "var(--surface-2)",
                          color: c.status === "Clôturée" ? "var(--text-secondary)" : "white",
                        }}>
                    {c.status}
                  </span>
                </div>
                <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                  <div className="h-full" style={{ width: `${c.progress}%`, background: "var(--primary)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const DepartmentRow = ({ dep, skills }) => (
  <>
    <div className="text-sm font-semibold flex items-center pl-2"
         style={{ color: "var(--primary)" }}>
      {dep.department}
    </div>
    {skills.map(s => {
      const v = dep.scores[s.id];
      return (
        <div key={s.id} className="hm-cell"
             style={{ background: heatColor(v), color: textColor(v) }}
             title={`${dep.department} — ${s.name}: ${v}`}
             data-testid={`hm-${dep.department}-${s.id}`}>
          {v?.toFixed(1)}
        </div>
      );
    })}
  </>
);

const Kpi = ({ icon, label, value, color }) => (
  <div className="surface-card p-5">
    <div className="flex items-center gap-3">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center"
           style={{ background: `${color}1a`, color }}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold font-display" style={{ color: "var(--primary)" }}>{value}</div>
        <div className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>{label}</div>
      </div>
    </div>
  </div>
);
