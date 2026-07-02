import { createContext, useContext, useState, useMemo, useCallback } from "react";
import { ROLE_USER } from "@/lib/api";

const RoleContext = createContext(null);

export const RoleProvider = ({ children }) => {
  const [role, setRole] = useState("Cadre");
  // In-memory only — never persisted (RGPD art. 3 & 7 — data minimization + limited retention)
  const [identityOverride, setIdentityOverride] = useState(null);
  const [evaluationOverride, setEvaluationOverride] = useState(null);

  const applyIdentity = useCallback(
    ({ prenom, nom, poste }) =>
      setIdentityOverride({ prenom, nom, poste, imported_at: new Date().toISOString() }),
    []
  );
  const applyEvaluation = useCallback((evaluation) => setEvaluationOverride(evaluation), []);
  const clearIdentity = useCallback(() => {
    setIdentityOverride(null);
    setEvaluationOverride(null);
  }, []);

  const value = useMemo(
    () => ({
      role, setRole,
      currentUserId: ROLE_USER[role],
      identityOverride, applyIdentity,
      evaluationOverride, applyEvaluation,
      clearIdentity,
    }),
    [role, identityOverride, evaluationOverride, applyIdentity, applyEvaluation, clearIdentity]
  );
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};

export const useRole = () => useContext(RoleContext);
