import { Request, Response, NextFunction } from "express";
import { HttpError } from "../lib/http-error";
import { extractToken, verifyToken } from "../lib/auth";
import { AuthUser, tienePermiso, Rol } from "@plato/shared";

// Extender Request para incluir usuario autenticado
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Middleware de autenticación: valida JWT y adjunta usuario a req. */
export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    throw new HttpError(401, "UNAUTHORIZED", "Token de acceso requerido.");
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      nombre: payload.nombre,
      rol: payload.rol,
    };
    next();
  } catch (e) {
    throw new HttpError(401, "INVALID_TOKEN", "Token inválido o expirado.");
  }
}

/** Middleware opcional: adjunta usuario si hay token válido, pero no falla si no hay. */
export function optionalAuthMiddleware(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req.headers.authorization);

  if (!token) {
    return next();
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      nombre: payload.nombre,
      rol: payload.rol,
    };
  } catch {
    // Token inválido: ignorar y continuar sin usuario
  }
  next();
}

/** Factory de middleware de autorización por permiso. */
export function requirePermiso(permiso: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new HttpError(401, "UNAUTHORIZED", "Usuario no autenticado.");
    }
    if (!tienePermiso(req.user.rol, permiso)) {
      throw new HttpError(403, "FORBIDDEN", `Permiso requerido: ${permiso}`);
    }
    next();
  };
}

/** Factory de middleware de autorización por roles. */
export function requireRol(...rolesPermitidos: Rol[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new HttpError(401, "UNAUTHORIZED", "Usuario no autenticado.");
    }
    if (!rolesPermitidos.includes(req.user.rol)) {
      throw new HttpError(403, "FORBIDDEN", `Rol requerido: ${rolesPermitidos.join(" o ")}`);
    }
    next();
  };
}

/** Middleware que valida acceso a recurso propio (ej. mesero solo ve sus mesas). */
export function requirePropioRecurso(getRecursoUserId: (req: Request) => string | Promise<string>) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new HttpError(401, "UNAUTHORIZED", "Usuario no autenticado.");
    }
    // ADMIN y GERENTE pueden acceder a todo
    if (["ADMIN", "GERENTE"].includes(req.user.rol)) {
      return next();
    }
    const recursoUserId = await getRecursoUserId(req);
    if (recursoUserId !== req.user.id) {
      throw new HttpError(403, "FORBIDDEN", "No tiene acceso a este recurso.");
    }
    next();
  };
}