import { useEffect, useState } from "react";
import { useRole } from "@/context/RoleContext";
import { getDevPlan, addDevItem, updateDevItem, aiSuggestions, getSkills, TYPE_META } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Sparkles, Plus, Loader2, BookOpen, GraduationCap, Users, Target, Coffee } from "lucide-react";
import { toast } from "sonner";

const ICONS = {
  formation: GraduationCap, lecture: BookOpen, mentoring: Users,
  mission: Target, atelier: Coffee,
};

const COLUMNS = [
  { key: "suggested", label: "Suggestions" },
  { key: "in_progress", label: "En cours" },
  { key: "done", label: "Terminé" },
];

export default function DevPlan() {
  const { currentUserId } = useRole();
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    const [d, s] = await Promise.all([getDevPlan(currentUserId), getSkills()]);
    setItems(d);
    setSkills(s);
  };
  useEffect(() => { refresh(); }, [currentUserId]);

  const runAI = async () => {
    setLoading(true);
    try {
      const r = await aiSuggestions(currentUserId);
      const suggestions = r.suggestions || [];
      for (const s of suggestions) {
        await addDevItem(currentUserId, {
          title: s.title,
          type: (s.type || "formation").toLowerCase(),
          skill_id: s.skill_id,
          status: "suggested",
          source: "Suggestion IA",
        });
      }
      toast.success(`${suggestions.length} suggestions IA ajoutées`);
      await refresh();
    } catch (e) {
      toast.error("Erreur IA : " + (e.response?.data?.detail || e.message));
    } finally {
      setLoading(false);
    }
  };

  const move = async (item, newStatus) => {
    await updateDevItem(currentUserId, item.id, newStatus);
    await refresh();
    toast.success("Statut mis à jour");
  };

  const skillName = (sid) => skills.find(s => s.id === sid)?.name || sid;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 fade-up">
        <div>
          <div className="label-eyebrow mb-2">Plan de développement individuel</div>
          <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
            Votre parcours, à votre rythme.
          </h1>
          <p className="mt-2 max-w-2xl" style={{ color: "var(--text-secondary)" }}>
            Faites évoluer vos soft-skills avec des actions concrètes : formations, lectures, missions et mentoring.
          </p>
        </div>
        <Button data-testid="ai-suggestions-btn" onClick={runAI} disabled={loading}
                style={{ background: "var(--accent)", color: "white" }}
                className="hover:opacity-90">
          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                   : <Sparkles className="w-4 h-4 mr-2" />}
          Suggestions IA
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 fade-up" style={{ animationDelay: "0.05s" }}>
        {COLUMNS.map(col => {
          const colItems = items.filter(i => i.status === col.key);
          return (
            <div key={col.key} className="space-y-3" data-testid={`col-${col.key}`}>
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold uppercase tracking-wider"
                    style={{ color: "var(--text-secondary)" }}>
                  {col.label}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full"
                      style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
                  {colItems.length}
                </span>
              </div>
              <div className="space-y-3 min-h-[120px]">
                {colItems.map(item => {
                  const Icon = ICONS[item.type] || GraduationCap;
                  const meta = TYPE_META[item.type] || { label: item.type, color: "#5B7B7A" };
                  return (
                    <div key={item.id}
                         className="p-4 bg-white rounded-xl border transition-all hover:shadow-md"
                         style={{ borderLeft: `4px solid ${meta.color}`, borderColor: "var(--border)" }}
                         data-testid={`dev-item-${item.id}`}>
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                             style={{ background: `${meta.color}1a`, color: meta.color }}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm leading-snug"
                             style={{ color: "var(--text-primary)" }}>
                            {item.title}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded-full" style={{ background: "var(--surface-2)" }}>
                              {meta.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full" style={{ background: "var(--surface-2)" }}>
                              {skillName(item.skill_id)}
                            </span>
                            {item.source && (
                              <span className="px-2 py-0.5 rounded-full text-white" style={{ background: meta.color }}>
                                {item.source}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2 flex-wrap">
                        {col.key !== "suggested" && (
                          <button onClick={() => move(item, "suggested")}
                                  className="text-xs px-2.5 py-1 rounded-md hover:bg-[color:var(--surface-2)]"
                                  data-testid={`move-suggest-${item.id}`}>
                            ← Suggérer
                          </button>
                        )}
                        {col.key !== "in_progress" && (
                          <button onClick={() => move(item, "in_progress")}
                                  className="text-xs px-2.5 py-1 rounded-md hover:bg-[color:var(--surface-2)]"
                                  data-testid={`move-progress-${item.id}`}>
                            En cours
                          </button>
                        )}
                        {col.key !== "done" && (
                          <button onClick={() => move(item, "done")}
                                  className="text-xs px-2.5 py-1 rounded-md hover:bg-[color:var(--surface-2)]"
                                  data-testid={`move-done-${item.id}`}>
                            Terminé ✓
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {colItems.length === 0 && (
                  <div className="p-4 text-center text-xs rounded-xl border border-dashed"
                       style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}>
                    Aucun élément pour le moment.
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
