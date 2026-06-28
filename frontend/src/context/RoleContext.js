import { createContext, useContext, useState, useMemo } from "react";
import { ROLE_USER } from "@/lib/api";

const RoleContext = createContext(null);

export const RoleProvider = ({ children }) => {
  const [role, setRole] = useState("Cadre");
  const value = useMemo(() => ({
    role, setRole, currentUserId: ROLE_USER[role],
  }), [role]);
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};

export const useRole = () => useContext(RoleContext);
