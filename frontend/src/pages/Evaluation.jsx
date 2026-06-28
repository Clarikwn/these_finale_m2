import { useEffect, useState } from "react";
import { useRole } from "@/context/RoleContext";
import { getSkills, getUsers, submitEvaluation } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const SCORE_LABELS = ["Insuffisant", "À développer", "Solide", "Avancé", "Exemplaire"];

export default function Evaluation() {
  const { role, currentUserId } = useRole();
  const [skills, setSkills] = useState([]);
  const [users, setUsers] = useState([]);
  const [targetId, setTargetId] = useState("u_cadre");
  const [responses, setResponses] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    Promise.all([getSkills(), getUsers()]).then(([s, u]) => {
      setSkills(s); setUsers(u);
      if (role === "Cadre") setTargetId(currentUserId);
    });
  }, [role, currentUserId]);

  const evaluatorType = role === "Cadre" ? "self"
                       : role === "Manager" ? "manager"
                       : "peer";

  const setScore = (sid, v) =>
    setResponses(p => ({ ...p, [sid]: { ...(p[sid] || {}), score: v } }));
  const setComment = (sid, v) =>
    setResponses(p => ({ ...p, [sid]: { ...(p[sid] || {}), comment: v } }));

  const completed = skills.filter(s => responses[s.id]?.score).length;
  const progress = skills.length ? Math.round((completed / skills.length) * 100) : 0;

  const submit = async () => {
    const entries = skills
      .filter(s => responses[s.id]?.score)
      .map(s => ({
        skill_id: s.id,
        score: responses[s.id].score,
        comment: responses[s.id].comment || "",
        evaluator_type: evaluatorType,
        evaluator_id: currentUserId,
      }));
    if (entries.length === 0) {
      toast.error("Évaluez au moins une compétence");
      return;
    }
    await submitEvaluation({
      target_id: targetId,
      evaluator_id: currentUserId,
      evaluator_type: evaluatorType,
      entries,
    });
    setSubmitted(true);
    toast.success("Évaluation enregistrée — merci !");
  };

  const targets = role === "Cadre" ? users.filter(u => u.id === currentUserId)
                  : users.filter(u => u.id !== currentUserId);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="fade-up">
        <div className="label-eyebrow mb-2">
          {role === "Cadre" ? "Auto-évaluation" : "Évaluation 360°"}
        </div>
        <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
          {role === "Cadre" ? "Évaluez vos soft-skills" : "Évaluez un·e collègue"}
        </h1>
        <p className="mt-2" style={{ color: "var(--text-secondary)" }}>
          Échelle bienveillante en 5 niveaux. Vos retours nourrissent un plan de développement personnalisé.
        </p>
      </header>

      {/* Target selector */}
      <div className="surface-card p-5 fade-up" style={{ animationDelay: "0.05s" }}>
        <div className="label-eyebrow mb-3">Personne évaluée</div>
        <div className="flex flex-wrap gap-2">
          {targets.map(u => (
            <button
              key={u.id}
              data-testid={`target-${u.id}`}
              onClick={() => setTargetId(u.id)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-full border transition-all ${
                targetId === u.id ? "border-transparent shadow-md" : "border-[color:var(--border)] hover:border-[color:var(--secondary)]"
              }`}
              style={{
                background: targetId === u.id ? "var(--primary)" : "white",
                color: targetId === u.id ? "white" : "var(--text-primary)",
              }}
            >
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold text-white"
                    style={{ background: u.avatar_color }}>{u.initials}</span>
              <span className="text-sm">{u.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-4 fade-up" style={{ animationDelay: "0.08s" }}>
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
          <div className="h-full transition-all duration-300"
               style={{ width: `${progress}%`, background: "var(--success)" }}
               data-testid="eval-progress" />
        </div>
        <span className="text-sm font-mono" style={{ color: "var(--text-secondary)" }}>
          {completed}/{skills.length}
        </span>
      </div>

      {/* Skill rows */}
      <div className="space-y-4">
        {skills.map((s, idx) => (
          <div key={s.id} className="surface-card p-6 fade-up"
               style={{ animationDelay: `${0.1 + idx * 0.04}s` }}
               data-testid={`skill-row-${s.id}`}>
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-display font-semibold text-lg" style={{ color: "var(--primary)" }}>
                  {s.name}
                </h3>
                <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                  {s.description}
                </p>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map(v => {
                  const active = responses[s.id]?.score === v;
                  return (
                    <button
                      key={v}
                      data-testid={`score-${s.id}-${v}`}
                      onClick={() => setScore(s.id, v)}
                      title={SCORE_LABELS[v-1]}
                      className="w-10 h-10 rounded-lg border text-sm font-semibold transition-all"
                      style={{
                        background: active ? "var(--primary)" : "white",
                        color: active ? "white" : "var(--text-secondary)",
                        borderColor: active ? "var(--primary)" : "var(--border)",
                      }}
                    >{v}</button>
                  );
                })}
              </div>
            </div>
            {responses[s.id]?.score && (
              <div className="mt-4">
                <Badge variant="outline" className="mb-2">
                  {SCORE_LABELS[responses[s.id].score - 1]}
                </Badge>
                <Textarea
                  data-testid={`comment-${s.id}`}
                  placeholder="Un commentaire concret pour ancrer votre évaluation…"
                  value={responses[s.id]?.comment || ""}
                  onChange={e => setComment(s.id, e.target.value)}
                  className="min-h-[70px] resize-none"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4">
        {submitted ? (
          <div className="flex items-center gap-2 text-sm font-medium" style={{ color: "var(--success)" }}>
            <CheckCircle2 className="w-5 h-5" />
            Vos réponses ont été transmises.
          </div>
        ) : <span />}
        <Button data-testid="submit-evaluation" onClick={submit}
                style={{ background: "var(--primary)", color: "white" }}
                className="hover:opacity-90 px-8">
          Envoyer mes réponses
        </Button>
      </div>
    </div>
  );
}
