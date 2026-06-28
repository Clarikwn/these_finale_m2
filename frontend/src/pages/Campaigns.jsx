import { useEffect, useState } from "react";
import { getAnalytics } from "@/lib/api";
import { Calendar, Users2, CheckCircle2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function Campaigns() {
  const [analytics, setAnalytics] = useState(null);
  useEffect(() => { getAnalytics().then(setAnalytics); }, []);
  if (!analytics) return <div className="max-w-7xl mx-auto px-6 py-16 text-center"
                              style={{ color: "var(--text-secondary)" }}>Chargement…</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 fade-up">
        <div>
          <div className="label-eyebrow mb-2">Campagnes d'évaluation</div>
          <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
            Orchestrez les vagues d'évaluation 360°.
          </h1>
          <p className="mt-2 max-w-2xl" style={{ color: "var(--text-secondary)" }}>
            Lancez, suivez et clôturez les campagnes avec une expérience homogène et fluide pour vos cadres.
          </p>
        </div>
        <Button data-testid="new-campaign" onClick={() => toast.info("Démo — lancement de campagne à venir")}
                style={{ background: "var(--primary)", color: "white" }} className="hover:opacity-90">
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle campagne
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 fade-up" style={{ animationDelay: "0.05s" }}>
        {analytics.campaigns.map(c => (
          <div key={c.id} className="surface-card p-6" data-testid={`campaign-card-${c.id}`}>
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display font-semibold text-lg leading-snug"
                    style={{ color: "var(--primary)" }}>{c.title}</h3>
                <div className="flex items-center gap-1 text-[11px] mt-2"
                     style={{ color: "var(--text-secondary)" }}>
                  <Calendar className="w-3 h-3" />{c.start} → {c.end}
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
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Users2 className="w-4 h-4" style={{ color: "var(--secondary)" }} />
                <div>
                  <div className="text-lg font-bold font-display" style={{ color: "var(--primary)" }}>{c.participants}</div>
                  <div className="text-[10px] uppercase tracking-wider"
                       style={{ color: "var(--text-secondary)" }}>Participants</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" style={{ color: "var(--success)" }} />
                <div>
                  <div className="text-lg font-bold font-display" style={{ color: "var(--primary)" }}>{c.completed}</div>
                  <div className="text-[10px] uppercase tracking-wider"
                       style={{ color: "var(--text-secondary)" }}>Complétées</div>
                </div>
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
              <div className="h-full transition-all"
                   style={{ width: `${c.progress}%`, background: "var(--primary)" }} />
            </div>
            <div className="mt-1 text-[11px] font-mono text-right"
                 style={{ color: "var(--text-secondary)" }}>{c.progress}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}
