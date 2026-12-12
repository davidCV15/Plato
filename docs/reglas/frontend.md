---
paths:
  - "frontend/src/**"
---

# Reglas de Frontend

> Justificación: [F-010](docs/historia/F-010.md)

- **AuthProvider en root layout**: Toute la app se envuelve en `<AuthProvider>` para acceso global a `useAuth()`.
- **Tokens en localStorage**: Access (8h) + Refresh (7d) — simple para MVP; migración a httpOnly cookies en fase 2.
- **Auto-refresh silencioso**: Al montar app, si access expira en <60s, refresca antes de que falle.
- **Interceptor 401 centralizado**: `authenticatedFetch` maneja 401 → refresh → retry automático; fallo = logout + redirect `/login`.
- **Login page standalone**: `/login` es página pública; rutas privadas se protegen con `useAuth()` o middleware futuro.
- **Header dinámico**: Usuario/rol real desde `useAuth()`; logout limpia localStorage y navega a `/login`.
- **RBAC client-side**: `hasPermission(user, permiso)` replica `PERMISOS` de `@plato/shared` para UI condicional.
- **Fallback demo**: Si API falla, UI muestra datos de `demo-data.ts` con badge "datos de demostración".
- **Suspense en login**: `loading.tsx` evita error de `useSearchParams` en build estático.
- **Componentes client-only**: Páginas que usan `useAuth()` o `localStorage` marcan `"use client"`.