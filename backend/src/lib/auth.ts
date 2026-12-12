import { hash, compare } from "bcryptjs";
import { sign, verify as jwtVerify, SignOptions } from "jsonwebtoken";
import { JwtPayload, Rol } from "@plato/shared";

const JWT_SECRET = process.env.JWT_SECRET ?? "cambia-esto-en-produccion";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "8h";
const JWT_REFRESH_EXPIRES_IN = "7d";

/** Hashea una contraseña con bcrypt. */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

/** Verifica una contraseña contra su hash. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return compare(password, hash);
}

/** Firma un access token (corta duración). */
export function signAccessToken(payload: Omit<JwtPayload, "iat" | "exp">): string {
  return sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as SignOptions);
}

/** Firma un refresh token (larga duración). */
export function signRefreshToken(payload: Omit<JwtPayload, "iat" | "exp">): string {
  return sign(payload, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN } as SignOptions);
}

/** Verifica y decodifica un token JWT. */
export function verifyToken(token: string): JwtPayload {
  return jwtVerify(token, JWT_SECRET) as JwtPayload;
}

/** Extrae el token del header Authorization: Bearer <token>. */
export function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  return authHeader.slice(7);
}

/** Crea payload estándar para un usuario. */
export function createUserPayload(user: {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
}): Omit<JwtPayload, "iat" | "exp"> {
  return {
    sub: user.id,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol,
  };
}