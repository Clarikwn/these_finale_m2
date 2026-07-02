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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 data-testid="profile-name" className="text-4xl sm:text-5xl font-bold font-display" style={{ color: "var(--primary)" }}>
              {displayName}
            </h1>
            <p data-testid="profile-title" className="mt-2 text-base" style={{ color: "var(--text-secondary)" }}>
              {displayTitle} · {user.department}
            </p>
            {identityOverride && (
              <div className="mt-3 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
                   style={{ background: "#4A6B5322", color: "var(--success)" }}
                   data-testid="cv-imported-badge">
                <FileCheck2 className="w-3.5 h-3.5" />
                Identité importée depuis votre CV — en session uniquement (non stockée)
              </div>
            )}
            {evaluationOverride && (
              <div className="mt-2 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full ml-0 md:ml-2"
                   style={{ background: "#C86F5322", color: "var(--accent)" }}
                   data-testid="cv-evaluation-badge">
                <FileCheck2 className="w-3.5 h-3.5" />
                Grille 360° personnalisée à partir de votre CV
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <CVUpload onEvaluationSubmitted={loadEvaluations} />
            <Button data-testid="ai-synthesis-btn" onClick={runAI} disabled={loadingAI}
                    style={{ background: "var(--accent)", color: "white" }}
                    className="hover:opacity-90">
              {loadingAI ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              Synthèse IA
            </Button>
          </div>
        </div>
      </section>

      {/* Radar + insights */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 fade-up" style={{ animationDelay: "0.05s" }}>
        <div className="surface-card p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-2xl font-display font-semibold" style={{ color: "var(--primary)" }}>
              Cartographie 360°
            </h2>
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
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
  <div className="surface-card p-5" data-testid={`insight-${testid}`}>
    <div className="flex items-center gap-2 mb-3" style={{ color: accent }}>
      {icon}
      <h3 className="text-sm font-semibold uppercase tracking-wider">{title}</h3>
    </div>
    <ul className="space-y-2">
      {items.map(i => (
        <li key={i.skill_id} className="flex justify-between items-center text-sm">
          <span style={{ color: "var(--text-primary)" }}>{i.skill_name}</span>
          <Badge variant="outline" className="font-mono">{i.others_avg}</Badge>
        </li>
      ))}
      {items.length === 0 && (
        <li className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Aucune donnée disponible.
        </li>
      )}
    </ul>
  </div>
);

const BlindCard = ({ icon, title, subtitle, items, color, testid }) => (
  <div className="surface-card p-6" data-testid={`card-${testid}`}>
    <div className="flex items-start gap-3 mb-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center"
           style={{ background: `${color}1a`, color }}>
        {icon}
      </div>
      <div>
        <h3 className="font-display font-semibold text-lg" style={{ color: "var(--primary)" }}>{title}</h3>
        <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>{subtitle}</p>
      </div>
    </div>
    {items.length === 0 ? (
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        Aucun écart significatif détecté — votre perception est alignée.
      </p>
    ) : (
      <ul className="space-y-2 mt-2">
        {items.map(i => (
          <li key={i.skill_id} className="flex items-center justify-between text-sm py-1.5 border-b border-dashed last:border-0"
              style={{ borderColor: "var(--border)" }}>
            <span>{i.skill_name}</span>
            <span className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
              auto {i.self} · autres {i.others_avg}
            </span>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const Skeleton = () => (
  <div className="max-w-7xl mx-auto px-6 py-16 text-center" style={{ color: "var(--text-secondary)" }}>
    Chargement du profil…
  </div>
);
