import { useEffect, useState } from "react";
import { useRole } from "@/context/RoleContext";
import { getEvaluations, getUsers, aiSynthesis } from "@/lib/api";
import SkillRadar from "@/components/SkillRadar";
import CVUpload from "@/components/CVUpload";
import ComparisonSection from "@/components/ComparisonSection";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, AlertCircle, Eye, Award, Loader2, FileCheck2 } from "lucide-react";
import { toast } from "sonner";

export default function Profile() {
  const { currentUserId, identityOverride, evaluationOverride } = useRole();
  const [user, setUser] = useState(null);
  const [apiData, setApiData] = useState(null);
  const [synth, setSynth] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  const loadEvaluations = async () => {
    const evals = await getEvaluations(currentUserId);
    setApiData(evals);
  };

  useEffect(() => {
    (async () => {
      const [users, evals] = await Promise.all([getUsers(), getEvaluations(currentUserId)]);
      setUser(users.find(u => u.id === currentUserId));
      setApiData(evals);
      setSynth("");
    })();
  }, [currentUserId]);

  // CV-based override takes precedence — unique 360° per imported CV (in-memory only, art. 3 & 7)
  const data = evaluationOverride || apiData;

  const runAI = async () => {
    setLoadingAI(true);
    try {
      const r = await aiSynthesis(currentUserId);
      setSynth(r.synthesis);
      toast.success("Synthèse IA générée");
    } catch (e) {
      toast.error("Erreur IA : " + (e.response?.data?.detail || e.message));
    } finally {
      setLoadingAI(false);
    }
  };

  if (!user || !data) return <Skeleton />;

  // RGPD: identity override applied only in-session, never persisted
  const displayName = identityOverride
    ? `${identityOverride.prenom || ""} ${identityOverride.nom || ""}`.trim() || user.name
    : user.name;
  const displayTitle = identityOverride?.poste || user.title;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Hero */}
      <section className="fade-up">
        <div className="label-eyebrow mb-2">Mon profil soft-skills</div>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex-1 min-w-0">
            <h1 data-testid="profile-name"
                className="text-4xl sm:text-5xl lg:text-6xl font-bold font-display leading-[1.05] tracking-tight"
                style={{ color: "var(--primary)" }}>
              {displayName}
            </h1>
            <p data-testid="profile-title" className="mt-3 text-base md:text-lg"
               style={{ color: "var(--text-secondary)" }}>
              {displayTitle} <span className="mx-2 opacity-40">·</span> {user.department}
            </p>
            {(identityOverride || evaluationOverride) && (
              <div className="mt-5 flex flex-wrap gap-2">
                {identityOverride && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full font-medium"
                        style={{ background: "#4A6B531f", color: "var(--success)" }}
                        data-testid="cv-imported-badge">
                    <FileCheck2 className="w-3 h-3" />
                    Identité importée du CV
                  </span>
                )}
                {evaluationOverride && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full font-medium"
                        style={{ background: "#C86F531f", color: "var(--accent)" }}
                        data-testid="cv-evaluation-badge">
                    <Sparkles className="w-3 h-3" />
                    Grille personnalisée par l'IA
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-full"
                      style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
                  Session uniquement · non stocké (RGPD)
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <CVUpload onEvaluationSubmitted={loadEvaluations} />
            <Button data-testid="ai-synthesis-btn" onClick={runAI} disabled={loadingAI}
                    style={{ background: "var(--accent)", color: "white" }}
                    className="hover:opacity-90 shadow-sm">
              {loadingAI ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              Synthèse IA
            </Button>
          </div>
        </div>
      </section>

      {/* Radar + insights */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 fade-up" style={{ animationDelay: "0.05s" }}>
        <div className="rounded-3xl p-6 md:p-8 lg:col-span-2 relative overflow-hidden"
             style={{
               background: "var(--surface)",
               border: "1px solid var(--border)",
               boxShadow: "0 12px 40px -20px rgba(44, 76, 59, 0.12)",
             }}>
          <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full opacity-25 blur-3xl pointer-events-none"
               style={{ background: "radial-gradient(circle, #5B7B7A55 0%, transparent 70%)" }} />
          <div className="flex items-baseline justify-between mb-4 relative">
            <div>
              <div className="label-eyebrow mb-1">Cartographie</div>
              <h2 className="text-2xl md:text-3xl font-display font-semibold" style={{ color: "var(--primary)" }}>
                Radar 360°
              </h2>
            </div>
            <div className="text-xs px-2.5 py-1 rounded-full"
                 style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
              Échelle 1–5
            </div>
          </div>
          <SkillRadar radar={data.radar} hasAI={!!evaluationOverride} />
        </div>

        <div className="space-y-4">
          <InsightCard icon={<TrendingUp className="w-4 h-4" />} title="Points forts" items={data.strengths}
                       accent="var(--success)" testid="strengths" />
          <InsightCard icon={<AlertCircle className="w-4 h-4" />} title="Axes prioritaires" items={data.gaps}
                       accent="var(--accent)" testid="gaps" />
        </div>
      </section>

      {/* Blind spots & hidden strengths */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 fade-up" style={{ animationDelay: "0.1s" }}>
        <BlindCard icon={<Eye className="w-5 h-5" />} title="Angles morts"
                   subtitle={evaluationOverride
                     ? "Ce que vous notez plus haut que l'IA"
                     : "Ce que vous notez plus haut que les autres"}
                   items={data.blind_spots} color="var(--accent)" testid="blind-spots" />
        <BlindCard icon={<Award className="w-5 h-5" />} title="Forces cachées"
                   subtitle={evaluationOverride
                     ? "Ce que l'IA voit dans votre CV et que vous sous-estimez"
                     : "Ce que les autres voient et que vous sous-estimez"}
                   items={data.hidden_strengths} color="var(--success)" testid="hidden-strengths" />
      </section>

      {/* Before/After CV comparison — only when CV imported */}
      {evaluationOverride && apiData && (
        <ComparisonSection before={apiData} after={evaluationOverride} />
      )}

      {/* AI Synthesis */}
      {synth && (
        <section className="surface-card p-8 fade-up" data-testid="ai-synthesis-result"
                 style={{ background: "linear-gradient(180deg, #fff 0%, #F2EFEB 100%)" }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-full flex items-center justify-center"
                 style={{ background: "var(--accent)" }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-xl font-display font-semibold" style={{ color: "var(--primary)" }}>
              Synthèse personnalisée
            </h3>
          </div>
          <div className="prose prose-sm max-w-none whitespace-pre-wrap"
               style={{ color: "var(--text-primary)", lineHeight: 1.7 }}>
            {synth}
          </div>
        </section>
      )}
    </div>
  );
}

const InsightCard = ({ icon, title, items, accent, testid }) => (
  <div className="rounded-2xl p-5 transition-all hover:shadow-md"
       style={{
         background: "var(--surface)",
         border: "1px solid var(--border)",
         boxShadow: "0 2px 12px -6px rgba(44, 76, 59, 0.08)",
       }}
       data-testid={`insight-${testid}`}>
    <div className="flex items-center gap-2 mb-4">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center"
           style={{ background: `${accent}1f`, color: accent }}>
        {icon}
      </div>
      <h3 className="text-[11px] font-bold uppercase tracking-widest"
          style={{ color: accent }}>{title}</h3>
    </div>
    <ul className="space-y-2.5">
      {items.map(i => (
        <li key={i.skill_id}
            className="flex justify-between items-center text-sm py-1">
          <span className="font-medium" style={{ color: "var(--text-primary)" }}>{i.skill_name}</span>
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md"
                style={{ background: "var(--surface-2)", color: "var(--primary)" }}>
            {(i.ai ?? i.others_avg)?.toFixed?.(2) ?? i.ai ?? i.others_avg}
          </span>
        </li>
      ))}
      {items.length === 0 && (
        <li className="text-xs italic" style={{ color: "var(--text-secondary)" }}>
          Aucune donnée disponible.
        </li>
      )}
    </ul>
  </div>
);

const BlindCard = ({ icon, title, subtitle, items, color, testid }) => (
  <div className="rounded-2xl p-6 transition-all hover:shadow-md"
       style={{
         background: "var(--surface)",
         border: "1px solid var(--border)",
         boxShadow: "0 2px 12px -6px rgba(44, 76, 59, 0.08)",
       }}
       data-testid={`card-${testid}`}>
    <div className="flex items-start gap-3 mb-4">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
           style={{ background: `${color}1a`, color }}>
        {icon}
      </div>
      <div>
        <h3 className="font-display font-semibold text-lg leading-tight"
            style={{ color: "var(--primary)" }}>{title}</h3>
        <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>{subtitle}</p>
      </div>
    </div>
    {items.length === 0 ? (
      <p className="text-sm italic mt-2" style={{ color: "var(--text-secondary)" }}>
        Aucun écart significatif détecté — votre perception est alignée.
      </p>
    ) : (
      <ul className="space-y-1 mt-2">
        {items.map(i => {
          const other = i.ai ?? i.others_avg;
          return (
            <li key={i.skill_id}
                className="flex items-center justify-between text-sm py-2.5 border-b border-dashed last:border-0"
                style={{ borderColor: "var(--border)" }}>
              <span className="font-medium" style={{ color: "var(--text-primary)" }}>{i.skill_name}</span>
              <span className="font-mono text-[11px]"
                    style={{ color: "var(--text-secondary)" }}>
                auto <span className="font-bold" style={{ color: "var(--primary)" }}>{i.self}</span>
                <span className="mx-1.5 opacity-40">·</span>
                IA <span className="font-bold" style={{ color }}>{other}</span>
              </span>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

const Skeleton = () => (
  <div className="max-w-7xl mx-auto px-6 py-16 text-center" style={{ color: "var(--text-secondary)" }}>
    Chargement du profil…
  </div>
);
