import { useEffect, useState } from "react";
import { useRole } from "@/context/RoleContext";
import { getTeam } from "@/lib/api";
import { ChevronRight, TrendingUp, AlertTriangle } from "lucide-react";

export default function Team() {
  const { currentUserId } = useRole();
  const [rows, setRows] = useState([]);

  useEffect(() => { getTeam(currentUserId).then(setRows); }, [currentUserId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="fade-up">
        <div className="label-eyebrow mb-2">Vue manager</div>
        <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
          Votre équipe en un regard.
        </h1>
        <p className="mt-2 max-w-2xl" style={{ color: "var(--text-secondary)" }}>
          Suivez la progression soft-skills de chaque membre, identifiez les forces et les besoins d'accompagnement.
        </p>
      </header>

      <div className="surface-card overflow-hidden fade-up" style={{ animationDelay: "0.05s" }}>
        <table className="w-full text-sm" data-testid="team-table">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider"
                style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
              <th className="px-6 py-4">Collaborateur</th>
              <th className="px-6 py-4">Score global</th>
              <th className="px-6 py-4">Force</th>
              <th className="px-6 py-4">À renforcer</th>
              <th className="px-6 py-4">Statut</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.user.id} className="border-t hover:bg-[color:var(--surface-2)] transition-colors"
                  style={{ borderColor: "var(--border)" }}
                  data-testid={`team-row-${r.user.id}`}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-xs"
                         style={{ background: r.user.avatar_color }}>{r.user.initials}</div>
                    <div>
                      <div className="font-medium" style={{ color: "var(--text-primary)" }}>{r.user.name}</div>
                      <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{r.user.title}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                      <div className="h-full" style={{ width: `${(r.global_score/5)*100}%`, background: "var(--primary)" }} />
                    </div>
                    <span className="font-mono text-xs" style={{ color: "var(--text-primary)" }}>{r.global_score}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1 text-xs font-medium"
                        style={{ color: "var(--success)" }}>
                    <TrendingUp className="w-3.5 h-3.5" />{r.top_skill}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1 text-xs font-medium"
                        style={{ color: "var(--accent)" }}>
                    <AlertTriangle className="w-3.5 h-3.5" />{r.weakness}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-[11px] font-semibold px-2 py-1 rounded-full"
                        style={{
                          background: r.evaluation_status === "Complète" ? "#4A6B5326" : "#DDA77B26",
                          color: r.evaluation_status === "Complète" ? "var(--success)" : "var(--accent)",
                        }}>
                    {r.evaluation_status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <ChevronRight className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
