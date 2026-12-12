import { z } from "zod";

/** Roles del sistema (coinciden con enum RolUsuario en Prisma). */
export const ROLES = [
  "ADMIN",
  "GERENTE",
  "CAJERO",
  "MESERO",
  "COCINA",
] as const;

export type Rol = (typeof ROLES)[number];

export const rolSchema = z.enum(ROLES);

/** Permisos por rol (para validación en frontend/backend). */
export const PERMISOS: Record<Rol, string[]> = {
  ADMIN: ["*"],
  GERENTE: [
    "mesas:read",
    "mesas:write",
    "productos:read",
    "productos:write",
    "pedidos:read",
    "pedidos:write",
    "pagos:read",
    "pagos:write",
    "facturas:read",
    "cajas:read",
    "cajas:write",
    "auditoria:read",
    "reportes:read",
  ],
  CAJERO: [
    "mesas:read",
    "pedidos:read",
    "pagos:read",
    "pagos:write",
    "facturas:read",
    "facturas:write",
    "cajas:read",
    "cajas:write",
  ],
  MESERO: [
    "mesas:read",
    "mesas:write",
    "productos:read",
    "pedidos:read",
    "pedidos:write",
  ],
  COCINA: [
    "pedidos:read",
    "pedidos:write",
  ],
};

/** Verifica si un rol tiene un permiso. */
export function tienePermiso(rol: Rol, permiso: string): boolean {
  const permisos = PERMISOS[rol];
  return permisos.includes("*") || permisos.includes(permiso);
}

/** Payload del JWT. */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  nombre: string;
  rol: Rol;
  iat?: number;
  exp?: number;
}

/** Respuesta de login. */
export const loginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  usuario: z.object({
    id: z.string(),
    email: z.string(),
    nombre: z.string(),
    rol: rolSchema,
  }),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

/** Request de login. */
export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

/** Request de refresh. */
export const refreshRequestSchema = z.object({
  refreshToken: z.string(),
});

export type RefreshRequest = z.infer<typeof refreshRequestSchema>;

/** Usuario autenticado (para adjuntar a req). */
export interface AuthUser {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
}