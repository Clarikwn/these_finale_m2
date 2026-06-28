import { useEffect, useState } from "react";
import { useRole } from "@/context/RoleContext";
import { getKudos, postKudos, getUsers, getSkills } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Sparkles, Award } from "lucide-react";
import { toast } from "sonner";

export default function Kudos() {
  const { currentUserId } = useRole();
  const [feed, setFeed] = useState([]);
  const [users, setUsers] = useState([]);
  const [skills, setSkills] = useState([]);
  const [to, setTo] = useState("");
  const [skill, setSkill] = useState("");
  const [msg, setMsg] = useState("");

  const refresh = async () => {
    const [k, u, s] = await Promise.all([getKudos(), getUsers(), getSkills()]);
    setFeed(k); setUsers(u); setSkills(s);
  };
  useEffect(() => { refresh(); }, []);

  const userById = (id) => users.find(u => u.id === id);
  const skillById = (id) => skills.find(s => s.id === id);
  const timeAgo = (iso) => {
    const d = (Date.now() - new Date(iso).getTime()) / 86400000;
    if (d < 1) return "Aujourd'hui";
    if (d < 2) return "Hier";
    return `Il y a ${Math.floor(d)} j`;
  };

  const send = async () => {
    if (!to || !skill || !msg.trim()) {
      toast.error("Complétez tous les champs");
      return;
    }
    await postKudos({ from_id: currentUserId, to_id: to, skill_id: skill, message: msg });
    setMsg(""); setTo(""); setSkill("");
    toast.success("Reconnaissance envoyée !");
    await refresh();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="fade-up">
        <div className="label-eyebrow mb-2">Reconnaissance entre pairs</div>
        <h1 className="text-4xl font-display font-bold" style={{ color: "var(--primary)" }}>
          Donnez des kudos. Valorisez les soft-skills.
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose */}
        <div className="lg:col-span-1 surface-card p-6 h-fit fade-up" style={{ animationDelay: "0.05s" }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-full flex items-center justify-center"
                 style={{ background: "var(--kudos)" }}>
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-display font-semibold text-lg" style={{ color: "var(--primary)" }}>
              Envoyer un kudo
            </h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider"
                     style={{ color: "var(--text-secondary)" }}>À qui ?</label>
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger data-testid="kudo-target" className="mt-1">
                  <SelectValue placeholder="Choisir un·e collègue" />
                </SelectTrigger>
                <SelectContent>
                  {users.filter(u => u.id !== currentUserId).map(u =>
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider"
                     style={{ color: "var(--text-secondary)" }}>Pour quelle soft-skill ?</label>
              <Select value={skill} onValueChange={setSkill}>
                <SelectTrigger data-testid="kudo-skill" className="mt-1">
                  <SelectValue placeholder="Choisir une compétence" />
                </SelectTrigger>
                <SelectContent>
                  {skills.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider"
                     style={{ color: "var(--text-secondary)" }}>Votre message</label>
              <Textarea
                data-testid="kudo-message"
                placeholder="Un moment précis, une qualité observée…"
                value={msg}
                onChange={e => setMsg(e.target.value)}
                className="mt-1 min-h-[90px] resize-none"
              />
            </div>
            <Button data-testid="kudo-send" onClick={send}
                    style={{ background: "var(--primary)", color: "white" }}
                    className="w-full hover:opacity-90">
              Envoyer
            </Button>
          </div>
        </div>

        {/* Feed */}
        <div className="lg:col-span-2 space-y-4">
          {feed.map((k, i) => {
            const from = userById(k.from_id);
            const to_ = userById(k.to_id);
            const sk = skillById(k.skill_id);
            return (
              <div key={k.id} className="kudo-card p-5 fade-up" data-testid={`kudo-${k.id}`}
                   style={{ animationDelay: `${0.05 + i * 0.03}s` }}>
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0"
                       style={{ background: from?.avatar_color || "#5B7B7A" }}>
                    {from?.initials || "?"}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm">
                      <span className="font-semibold" style={{ color: "var(--primary)" }}>{from?.name}</span>
                      <span style={{ color: "var(--text-secondary)" }}> a reconnu </span>
                      <span className="font-semibold" style={{ color: "var(--primary)" }}>{to_?.name}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full"
                            style={{ background: "var(--kudos)", color: "#5a3d00" }}>
                        <Award className="w-3 h-3" />
                        {sk?.name}
                      </span>
                      <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        · {timeAgo(k.created_at)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
                      « {k.message} »
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
