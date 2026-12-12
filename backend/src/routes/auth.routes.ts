import { Router } from "express";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { verifyPassword, signAccessToken, signRefreshToken, createUserPayload, verifyToken } from "../lib/auth";
import { authMiddleware } from "../middleware/auth";
import { loginRequestSchema, refreshRequestSchema, loginResponseSchema, Rol } from "@plato/shared";

export const authRouter = Router();

/** POST /api/v1/auth/login - Inicio de sesión */
authRouter.post("/login", async (req, res) => {
  const parsed = loginRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Datos de login inválidos.", parsed.error.issues);
  }

  const { email, password } = parsed.data;

  const usuario = await prisma.usuario.findUnique({
    where: { email },
    select: { id: true, email: true, nombre: true, passwordHash: true, rol: true, activo: true },
  });

  if (!usuario || !usuario.activo) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Credenciales inválidas.");
  }

  const passwordOk = await verifyPassword(password, usuario.passwordHash);
  if (!passwordOk) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Credenciales inválidas.");
  }

  const payload = createUserPayload({
    id: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    rol: usuario.rol as Rol,
  });

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  const response = loginResponseSchema.parse({
    accessToken,
    refreshToken,
    usuario: {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol,
    },
  });

  res.json({ data: response });
});

/** POST /api/v1/auth/refresh - Renovar access token */
authRouter.post("/refresh", async (req, res) => {
  const parsed = refreshRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Refresh token requerido.", parsed.error.issues);
  }

  const { refreshToken } = parsed.data;

  try {
    const payload = verifyToken(refreshToken);

    // Verificar que el usuario sigue existiendo y activo
    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, nombre: true, rol: true, activo: true },
    });

    if (!usuario || !usuario.activo) {
      throw new HttpError(401, "INVALID_TOKEN", "Usuario no encontrado o inactivo.");
    }

    const newPayload = createUserPayload({
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol as Rol,
    });

    const accessToken = signAccessToken(newPayload);
    const newRefreshToken = signRefreshToken(newPayload);

    res.json({
      data: {
        accessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch {
    throw new HttpError(401, "INVALID_TOKEN", "Refresh token inválido o expirado.");
  }
});

/** GET /api/v1/auth/me - Usuario autenticado actual */
authRouter.get("/me", authMiddleware, async (req, res) => {
  // El middleware ya validó y adjuntó req.user
  const usuario = await prisma.usuario.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, nombre: true, rol: true, activo: true, creadoEn: true },
  });

  if (!usuario) {
    throw new HttpError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
  }

  res.json({ data: usuario });
});