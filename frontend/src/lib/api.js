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
