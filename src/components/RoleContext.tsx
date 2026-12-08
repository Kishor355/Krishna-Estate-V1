"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Role } from "@/lib/types";
type Ctx = { role: Role; setRole: (role: Role) => void; ready: boolean; hosted: boolean; userEmail: string | null; authError: string | null; signOut: () => Promise<void> };
const RoleCtx = createContext<Ctx>({ role: "guest", setRole: () => {}, ready: false, hosted: false, userEmail: null, authError: null, signOut: async () => {} });
export function RoleProvider({ children }: { children: React.ReactNode }) {
 const [role, setRoleState] = useState<Role>("guest"); const [ready, setReady] = useState(false);
 useEffect(() => { const saved = window.localStorage.getItem("kp.role") as Role | null; if (["guest","paid","admin","subadmin"].includes(saved ?? "")) setRoleState(saved!); setReady(true); }, []);
 const setRole = useCallback((next: Role) => { setRoleState(next); window.localStorage.setItem("kp.role", next); }, []);
 const signOut = useCallback(async () => { setRole("guest"); }, [setRole]);
 return <RoleCtx.Provider value={{ role, setRole, ready, hosted: false, userEmail: null, authError: null, signOut }}>{children}</RoleCtx.Provider>;
}
export const useRole = () => useContext(RoleCtx);
