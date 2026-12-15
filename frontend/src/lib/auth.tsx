"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { type AuthUser, type LoginResponse, type LoginRequest, type RefreshRequest, type Rol } from "@plato/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helpers fuera del componente
async function doLogin(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Credenciales inválidas");
  }

  return response.json();
}

async function doRefresh(refreshToken: string) {
  const response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
    throw new Error("Refresh failed");
  }

  return response.json();
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar usuario desde localStorage al iniciar
  useEffect(() => {
    const storedUser = localStorage.getItem("plato_user");
    const storedAccess = localStorage.getItem("plato_access");
    const storedRefresh = localStorage.getItem("plato_refresh");

    if (storedUser && storedAccess) {
      try {
        setUser(JSON.parse(storedUser));
        // Verificar si el access token sigue válido, si no, refrescar
        const payload = JSON.parse(atob(storedAccess.split(".")[1]));
        const now = Math.floor(Date.now() / 1000);
        if (payload.exp < now + 60) {
          // Expira en menos de 1 min, refrescar
          refresh().catch(() => logout());
        }
      } catch {
        // Token inválido, limpiar
        logout();
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: LoginRequest) => {
    const data = await doLogin(credentials);

    // Guardar tokens y usuario
    localStorage.setItem("plato_access", data.accessToken);
    localStorage.setItem("plato_refresh", data.refreshToken);
    localStorage.setItem("plato_user", JSON.stringify(data.usuario));

    setUser(data.usuario);
  };

  const logout = () => {
    localStorage.removeItem("plato_access");
    localStorage.removeItem("plato_refresh");
    localStorage.removeItem("plato_user");
    setUser(null);
  };

  const refresh = async () => {
    const refreshToken = localStorage.getItem("plato_refresh");
    if (!refreshToken) {
      logout();
      throw new Error("No refresh token");
    }

    const data = await doRefresh(refreshToken);

    localStorage.setItem("plato_access", data.accessToken);
    localStorage.setItem("plato_refresh", data.refreshToken);
  };

  // Interceptor para peticiones autenticadas (para uso dentro del provider)
  const authFetch = async (url: string, options: RequestInit = {}) => {
    const accessToken = localStorage.getItem("plato_access");
    const headers = new Headers(options.headers);
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
    headers.set("Content-Type", "application/json");

    let response = await fetch(url, { ...options, headers });

    // Si 401, intentar refresh una vez
    if (response.status === 401) {
      try {
        await refresh();
        const newAccessToken = localStorage.getItem("plato_access");
        headers.set("Authorization", `Bearer ${newAccessToken}`);
        response = await fetch(url, { ...options, headers });
      } catch {
        logout();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        throw new Error("Sesión expirada");
      }
    }

    return response;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Helper para peticiones autenticadas desde Server Components o sin context
export async function authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = typeof window !== "undefined" ? localStorage.getItem("plato_access") : null;
  const headers = new Headers(options.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  headers.set("Content-Type", "application/json");
  return fetch(url, { ...options, headers });
}

// Verificar permisos
export function hasPermission(user: AuthUser | null, permiso: string): boolean {
  if (!user) return false;
  if (user.rol === "ADMIN") return true;
  // Permisos definidos en shared (replicados aquí para client-side)
  const PERMISOS: Record<Rol, string[]> = {
    ADMIN: ["*"],
    GERENTE: [
      "mesas:read", "mesas:write",
      "productos:read", "productos:write",
      "pedidos:read", "pedidos:write",
      "pagos:read", "pagos:write",
      "facturas:read", "facturas:write",
      "cajas:read", "cajas:write",
      "auditoria:read", "reportes:read",
    ],
    CAJERO: [
      "mesas:read", "pedidos:read", "pagos:read", "pagos:write",
      "facturas:read", "facturas:write", "cajas:read", "cajas:write",
    ],
    MESERO: [
      "mesas:read", "mesas:write", "productos:read",
      "pedidos:read", "pedidos:write",
    ],
    COCINA: [
      "pedidos:read", "pedidos:write",
    ],
  };
  const perms = PERMISOS[user.rol];
  return perms.includes("*") || perms.includes(permiso);
}