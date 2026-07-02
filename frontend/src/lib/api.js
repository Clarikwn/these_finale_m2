import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const getUsers = () => api.get("/users").then(r => r.data);
export const getSkills = () => api.get("/skills").then(r => r.data);
export const getEvaluations = (id) => api.get(`/evaluations/${id}`).then(r => r.data);
export const submitEvaluation = (payload) => api.post("/evaluations", payload).then(r => r.data);
export const getKudos = () => api.get("/kudos").then(r => r.data);
export const postKudos = (payload) => api.post("/kudos", payload).then(r => r.data);
export const getDevPlan = (id) => api.get(`/dev-plan/${id}`).then(r => r.data);
export const addDevItem = (id, payload) => api.post(`/dev-plan/${id}`, payload).then(r => r.data);
export const updateDevItem = (uid, iid, status) =>
  api.patch(`/dev-plan/${uid}/${iid}`, { status }).then(r => r.data);
export const getResources = () => api.get("/resources").then(r => r.data);
export const getAnalytics = () => api.get("/analytics").then(r => r.data);
export const getTeam = (mid) => api.get(`/team/${mid}`).then(r => r.data);
export const aiSynthesis = (target_id) => api.post("/ai/synthesis", { target_id }).then(r => r.data);
export const aiSuggestions = (target_id) => api.post("/ai/dev-suggestions", { target_id }).then(r => r.data);

export const SKILL_META = {
  communication: { color: "#2C4C3B", icon: "MessageCircle" },
  leadership: { color: "#5B7B7A", icon: "Compass" },
  intelligence_emotionnelle: { color: "#C86F53", icon: "Heart" },
  gestion_conflits: { color: "#DDA77B", icon: "Handshake" },
  adaptabilite: { color: "#4A6B53", icon: "Shuffle" },
  esprit_critique: { color: "#5B7B7A", icon: "Lightbulb" },
  collaboration: { color: "#2C4C3B", icon: "Users" },
  vision_strategique: { color: "#C86F53", icon: "Target" },
};

const SKILL_NAMES = {
  communication: "Communication",
  leadership: "Leadership",
  intelligence_emotionnelle: "Intelligence émotionnelle",
  gestion_conflits: "Gestion des conflits",
  adaptabilite: "Adaptabilité",
  esprit_critique: "Esprit critique",
  collaboration: "Collaboration",
  vision_strategique: "Vision stratégique",
};

/**
 * Build a full evaluation payload (radar + insights) from CV-derived AI evaluations.
 * Each suggestion carries: skill_id, ai_score (LLM's evaluation), self_score (user's validated),
 * rationale. In-memory only (RGPD art. 3 & 7).
 */
export function buildEvaluationFromSuggestions(suggestions) {
  const radar = suggestions.map(s => ({
    skill_id: s.skill_id,
    skill_name: SKILL_NAMES[s.skill_id] || s.skill_id,
    self: s.self_score ?? s.score,
    ai: s.ai_score ?? s.score,
    rationale: s.rationale || "",
    // Kept for backward compatibility with existing components
    others_avg: s.ai_score ?? s.score,
  }));
  const scored = radar.filter(r => r.ai != null);
  const strengths = [...scored].sort((a, b) => b.ai - a.ai).slice(0, 3);
  const gaps = [...scored].sort((a, b) => a.ai - b.ai).slice(0, 3);
  // Blind spots: self significantly higher than AI
  const blind_spots = radar.filter(r => r.self != null && r.ai != null && r.self - r.ai >= 1);
  // Hidden strengths: AI significantly higher than self
  const hidden_strengths = radar.filter(r => r.self != null && r.ai != null && r.ai - r.self >= 1);
  return { radar, strengths, gaps, blind_spots, hidden_strengths, source: "cv" };
}

export const TYPE_META = {
  formation: { label: "Formation", color: "#2C4C3B" },
  lecture: { label: "Lecture", color: "#5B7B7A" },
  mentoring: { label: "Mentoring", color: "#C86F53" },
  mission: { label: "Mission", color: "#4A6B53" },
  atelier: { label: "Atelier", color: "#DDA77B" },
};

export const ROLE_USER = {
  RH: "u_rh",
  Manager: "u_manager",
  Cadre: "u_cadre",
};
