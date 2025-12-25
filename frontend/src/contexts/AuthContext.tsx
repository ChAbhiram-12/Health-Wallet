import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "@/lib/api";

type UserRole = "owner" | "viewer";

interface AuthUser {
  id: number | string;
  email: string;
  full_name?: string | null;
  role?: UserRole | null;
  auth_provider?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  userRole: UserRole | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem("auth_token");
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await api.getProfile();
      if (response.data?.user) {
        const u = response.data.user as AuthUser;
        setUser(u);
        setUserRole((u.role as UserRole) || "owner");
      } else {
        localStorage.removeItem("auth_token");
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    };

    init();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const response = await api.login(email, password);
      if (response.error) {
        console.error('Login error:', response.error);
        return { error: new Error(response.error) };
      }

      if (response.data?.user && response.data?.token) {
        const u = response.data.user as AuthUser;
        setUser(u);
        setUserRole((u.role as UserRole) || "owner");
        return { error: null };
      }

      return { error: new Error('Invalid response from server') };
    } catch (error) {
      console.error('Sign in exception:', error);
      return { error: error instanceof Error ? error : new Error('Sign in failed') };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const response = await api.register(email, password, fullName);
      if (response.error) {
        console.error('Registration error:', response.error);
        return { error: new Error(response.error) };
      }

      if (response.data?.user && response.data?.token) {
        const u = response.data.user as AuthUser;
        setUser(u);
        setUserRole((u.role as UserRole) || "owner");
        return { error: null };
      }

      return { error: new Error('Invalid response from server') };
    } catch (error) {
      console.error('Sign up exception:', error);
      return { error: error instanceof Error ? error : new Error('Registration failed') };
    }
  };

  const signOut = async () => {
    await api.logout();
    setUser(null);
    setUserRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userRole,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
