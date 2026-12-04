import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

export type Role = "admin" | "editor" | null;

interface AuthContextType {
  user: User | null;
  role: Role;
  isStaff: boolean;
  isAdmin: boolean;
  loading: boolean;
  /** Re-read the role from a fresh ID token (after an admin changes it). */
  refreshRole: () => Promise<Role>;
  signInWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

async function readRole(user: User | null, force = false): Promise<Role> {
  if (!user) return null;
  try {
    const token = await user.getIdTokenResult(force);
    const r = token.claims.role;
    return r === "admin" || r === "editor" ? r : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setRole(await readRole(u));
      setLoading(false);
    });
  }, []);

  const refreshRole = useCallback(async () => {
    const r = await readRole(auth.currentUser, true);
    setRole(r);
    return r;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setRole(await readRole(result.user, true));
    return result.user;
  }, []);

  const logout = useCallback(() => signOut(auth), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isStaff: role === "admin" || role === "editor",
        isAdmin: role === "admin",
        loading,
        refreshRole,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
