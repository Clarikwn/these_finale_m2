import { useEffect, useState } from "react";
import { getResources, getSkills } from "@/lib/api";
import { BookOpen, Clock, ExternalLink } from "lucide-react";

export default function Resources() {
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    Promise.all([getResources(), getSkills()]).then(([r, s]) => { setItems(r); setSkills(s); });
  }, []);

  const filtered = filter === "all" ? items : items.filter(i => i.skill_id === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="fade-up">
        <div className="label-eyebrow mb-2">Bibliothèque</div>
        <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
          Ressources soft-skills sélectionnées.
        </h1>
      </header>

      <div className="flex flex-wrap gap-2 fade-up" style={{ animationDelay: "0.05s" }}>
        <FilterPill active={filter === "all"} onClick={() => setFilter("all")} testid="filter-all">
          Toutes
        </FilterPill>
        {skills.map(s => (
          <FilterPill key={s.id} active={filter === s.id} onClick={() => setFilter(s.id)}
                      testid={`filter-${s.id}`}>
            {s.name}
          </FilterPill>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 fade-up"
           style={{ animationDelay: "0.1s" }}>
        {filtered.map(r => (
          <a key={r.id} href={r.url} className="surface-card p-6 block"
             data-testid={`resource-${r.id}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-1 rounded-full"
                    style={{ background: "var(--surface-2)", color: "var(--secondary)" }}>
                {r.type}
              </span>
              <ExternalLink className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
            </div>
            <h3 className="font-display font-semibold text-lg leading-snug"
                style={{ color: "var(--primary)" }}>{r.title}</h3>
            <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>{r.description}</p>
            <div className="flex items-center gap-3 mt-4 text-xs"
                 style={{ color: "var(--text-secondary)" }}>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{r.duration}</span>
              <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />
                {skills.find(s => s.id === r.skill_id)?.name}
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

const FilterPill = ({ active, onClick, children, testid }) => (
  <button data-testid={testid} onClick={onClick}
          className="px-4 py-1.5 rounded-full text-sm transition-all"
          style={{
            background: active ? "var(--primary)" : "var(--surface)",
            color: active ? "white" : "var(--text-secondary)",
            border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
          }}>
    {children}
  </button>
);
