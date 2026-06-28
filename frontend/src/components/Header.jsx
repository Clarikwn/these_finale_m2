import { NavLink, useNavigate } from "react-router-dom";
import { Train, Sparkles } from "lucide-react";
import { useRole } from "@/context/RoleContext";

const ROLES = ["Cadre", "Manager", "RH"];

const NAV_BY_ROLE = {
  Cadre: [
    { to: "/", label: "Profil" },
    { to: "/evaluation", label: "Évaluation 360°" },
    { to: "/dev-plan", label: "Plan de développement" },
    { to: "/kudos", label: "Reconnaissances" },
    { to: "/resources", label: "Ressources" },
  ],
  Manager: [
    { to: "/team", label: "Mon équipe" },
    { to: "/evaluation", label: "Évaluer" },
    { to: "/kudos", label: "Reconnaissances" },
    { to: "/resources", label: "Ressources" },
  ],
  RH: [
    { to: "/analytics", label: "Cartographie" },
    { to: "/campaigns", label: "Campagnes" },
    { to: "/kudos", label: "Reconnaissances" },
    { to: "/resources", label: "Ressources" },
  ],
};

export default function Header() {
  const { role, setRole } = useRole();
  const navigate = useNavigate();
  const items = NAV_BY_ROLE[role];

  const handleRoleChange = (r) => {
    setRole(r);
    const defaultRoute = { Cadre: "/", Manager: "/team", RH: "/analytics" }[r];
    navigate(defaultRoute);
  };

  return (
    <header className="glass-header sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
               style={{ background: "var(--primary)" }}>
            <Train className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-base leading-tight" style={{ color: "var(--primary)" }}>
              SoftRail
            </div>
            <div className="text-[10px] tracking-[0.18em] uppercase" style={{ color: "var(--text-secondary)" }}>
              DRH · Soft-skills
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 ml-6">
          {items.map(n => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              data-testid={`nav-${n.to.replace("/", "") || "home"}`}
              className={({ isActive }) =>
                `px-3 py-2 text-sm rounded-lg transition-colors ${
                  isActive ? "text-[color:var(--primary)] font-semibold bg-[color:var(--surface-2)]"
                           : "text-[color:var(--text-secondary)] hover:text-[color:var(--primary)]"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 text-xs px-3 py-1.5 rounded-full"
               style={{ background: "var(--surface-2)", color: "var(--secondary)" }}>
            <Sparkles className="w-3.5 h-3.5" />
            Mode démo
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full"
               style={{ background: "var(--surface-2)" }}>
            {ROLES.map(r => (
              <button
                key={r}
                data-testid={`role-switcher-${r.toLowerCase()}`}
                onClick={() => handleRoleChange(r)}
                data-active={role === r}
                className="role-pill"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
