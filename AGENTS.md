# AGENTS.md
Contexto mínimo para cualquier agente de código. Aquí va solo lo que aplica en toda sesión; el resto se lee bajo demanda (ver **Estructura de la documentación**).
## Qué es este repo
 
**Plato**, gestión integral de restaurantes. Monorepo pnpm (Node >=22): Next.js 16 + Express 5 + Prisma 5.22.0 + PostgreSQL.
 
- `frontend`: Next.js 16 (App Router) + Tailwind CSS 4, en `:3000`. Alias `@/*` → `src/*`.
- `backend`: Express 5 + TypeScript, en `:4000`. `src/app.ts` arma la app; `src/index.ts` la arranca.
- `packages/shared` (`@plato/shared`): tipos, esquemas Zod y etiquetas. Compila a `dist/` (CommonJS).
- `docs/architecture.md`: decisiones técnicas y roadmap. `README.md`: especificación del producto.

Estado actual: **MVP backend completo** (Fase 1). Prisma 5.22.0 + PostgreSQL schema implementado con 14 modelos y 8 enums. Seed con 8 usuarios, 6 categorías, 24 productos, 10 mesas. API usa Prisma (no datos en memoria). Frontend aún usa demo-data como fallback. Sin tests.

## Antes de trabajar
 
- Antes de tocar un archivo, lee en `docs/reglas/` las reglas cuyo `paths:` lo incluya.
- Cuando aquí se mencione `/<nombre>`, lee `.opencode/skills/<nombre>/SKILL.md` y sigue sus pasos.

## Comandos

```bash
pnpm install
pnpm dev            # build de shared + shared/backend/frontend en paralelo
pnpm dev:frontend   # build de shared + solo frontend
pnpm dev:backend    # build de shared + solo backend
pnpm build          # build topológico: shared -> backend/frontend
pnpm typecheck      # tsc en los 3 paquetes
pnpm format         # Prettier (no hay ESLint)
pnpm start:frontend # requiere pnpm build previo
pnpm start:backend  # requiere pnpm build previo

# Prisma (backend)
pnpm --filter @plato/backend prisma:generate   # genera cliente
pnpm --filter @plato/backend prisma:migrate    # migraciones dev
pnpm --filter @plato/backend prisma:migrate:deploy # migraciones prod
pnpm --filter @plato/backend prisma:seed       # seed datos demo
pnpm --filter @plato/backend prisma:studio     # GUI BD
pnpm --filter @plato/backend db:reset          # reset BD (cuidado)
```

Verificación mínima antes de cerrar un cambio: `pnpm typecheck` y `pnpm build` (ambos deben pasar). No hay runner de tests; no inventes uno sin pedirlo.

### Gotcha: `@plato/shared` debe estar compilado

API y web importan `dist/` de `@plato/shared`, no su código fuente. Por eso:

- En un clon limpio, corre `pnpm build` antes de `pnpm typecheck` (typecheck no compila shared).
- `pnpm --filter @plato/backend dev` o `...frontend dev` por sí solos fallan si shared nunca se compiló. Usa los scripts raíz o compila shared primero.
- Tras editar `packages/shared`, reconstruye. `pnpm dev` ya deja un `tsc --watch`, pero si corres solo un app, haz `pnpm --filter @plato/shared build`.
- Shared emite CJS vía `tsc`; no cambies a source-only/ESM sin ajustar ambos consumidores.

## Entorno

- Cada app carga su propio `.env`: `backend/.env` (dotenv sobre su cwd) y `frontend/.env` (Next). El `.env` de la raíz es solo para Docker Compose.
- Sin `.env`, los defaults funcionan: API en `:4000` y web apuntando a `http://localhost:4000`.
- `CORS_ORIGIN` de la API debe incluir el origen de la web (`http://localhost:3000`); acepta lista separada por comas.
- La web consulta la API del lado del servidor (`API_URL`) con timeout de 2.5 s y **cae a datos demo si falla**. Ver el aviso "datos de demostración" es comportamiento esperado, no un bug. La página es `force-dynamic`.
- No hay Docker ni PostgreSQL corriendo por defecto; `docker-compose.yml` (Postgres 17 + Adminer) levanta la BD. Prisma 5.22.0 instalado. Comandos: `pnpm --filter @plato/backend prisma:migrate`, `prisma:seed`, `db:reset`.

## Flujo de ramas
 
| Rama | Uso |
|---|---|
| `Hd_dev` | Desarrollo diario. De aquí salen `agente/*` y `feature/*`, y vuelven por PR. |
| `integracion` | Lo aprobado se junta aquí antes de salir. |
| `produccion` | Versión desplegada. Solo la mueve el líder del proyecto. |
| `main` / `master` | Protegidas. Los agentes no las tocan. |

## Convenciones
 
0. Commits en español con [Conventional Commits](https://www.conventionalcommits.org/es/) y el área (`fix(permisos): ...`). Sin coautores de IA ni externos.
1. Nada falla en silencio: una operación o reintenta o lo dice con el motivo. Un `catch {}` vacío es un bug.
2. Nada se borra sin vuelta atrás.
3. Toda regla nueva lleva una prueba que FALLA con el código anterior. No hay runner de tests y no se añade sin pedirlo: mientras tanto, documenta en la nota de historia los pasos o el comando que reproducen el fallo.
4. Lo que ya funciona en producción no se rediseña: antes de tocar algo, `git diff origin/produccion -- <archivo>`.
5. Sin emojis en código, documentación ni commits.

## Convenciones de código
 
- Respuestas de API: `{ data, meta? }`; errores: `{ error: { code, message, details? } }`.
- Valida entradas con los esquemas Zod de `@plato/shared`. En rutas, lanza `HttpError` (`src/lib/http-error.ts`); el middleware central formatea la respuesta.
- Rutas bajo `/api/v1`; `/health` queda fuera del prefijo.
- UI, comentarios, docs y textos visibles en español. Identificadores técnicos en inglés cuando sea natural.
- Comillas dobles, Prettier `printWidth: 100`. No agregues ESLint sin acordarlo.

## Quirks del toolchain
 
- pnpm 12 declara builds permitidos en `pnpm-workspace.yaml` con `allowBuilds`. Ante `ERR_PNPM_IGNORED_BUILDS`: `pnpm approve-builds --all`.
- TypeScript fijado en `^5.9.3`; no subir a 7 sin validar. Next `16.5.1` y React `19.3.1` exactos.
- En PowerShell, las advertencias de pnpm salen como `NativeCommandError`. Confirma con el exit code.
- No commitees `.env`, `dist/`, `.next/` ni `node_modules/`.

## Método
 
- Medir antes de tocar: perfil en el navegador, `EXPLAIN` y conteo de consultas.
- Verificar en el navegador antes de decir "verificado", comprobando que no se estén viendo datos demo.
- Investigar cómo lo resuelven los productos de referencia antes de diseñar algo que ya existe.

## Varios agentes a la vez

- **Un agente por worktree**, ramas `agente/*` o `feature/*` desde `Hd_dev`.
- Un agente por worktree. Máximo 4 workers simultáneos.
- Solo un agente usa el navegador a la vez; los demás: `pnpm typecheck` y `pnpm build`.
- Pruebas en primer plano con tiempo máximo. Tras 10 min sin entregar, se lee su terminal y se destraba o relanza.
- Un revisor crítico aparte lee el diff completo, corre typecheck y build, y reporta en formato fijo; no corrige.
- Detalle: `docs/reglas/varios-agentes.md`.

## Cierre de un cambio (obligatorio, antes del PR)
 
Ejecuta `/cerrar-cambio` en tu rama `agente/*` o `feature/*`. En un mismo commit:
 
- [ ] Nota de historia en `docs/historia/F-0xx.md` (qué pasó, mediciones, decisiones, por qué).
- [ ] Regla en `docs/reglas/<area>.md` (una frase, con `> Justificación: [F-0xx]`).
- [ ] Prueba o reproducción que falla con el código anterior, descrita en el mensaje del commit.
- [ ] `pnpm typecheck` y `pnpm build` pasan.
- [ ] `scripts/revisar-contexto.sh` sin avisos.
 
Después: push de tu rama y PR hacia `Hd_dev`. El hook de bloqueos no revisa este cierre; es responsabilidad del agente.

## Prohibido
 
Aunque tu herramienta no lo bloquee:
 
- Hacer push a `integracion`, `produccion`, `main` o `master`.
- Hacer merge de un PR.
- Escribir en producción.
- Commitear claves, `.env`, `dist/`, `.next/` o `node_modules/`.



| Qué | Dónde | Cuándo se lee |
|---|---|---|
| Lo que aplica en toda sesión | `AGENTS.md` | Siempre. Tope: 200 líneas / 20.000 caracteres |
| Reglas de un área, una frase cada una | `docs/reglas/<area>.md` con `paths:` | Al tocar archivos de esa área |
| Reglas transversales de operativa y git | `docs/reglas/varios-agentes.md`, `permisos.md` | Al trabajar en paralelo o con git |
| Historia de cada feature o incidente | `docs/historia/F-0xx.md` | Con `grep`, cuando hace falta el porqué |
| Procedimientos de varios pasos | `.opencode/skills/<nombre>/SKILL.md` | Al invocar `/<nombre>` |
| Pendientes | `docs/PENDIENTES.md` (crear si hace falta) | Bajo demanda |
 
Prohibido: narrativa aquí, una regla en dos archivos, reglas vigentes solo dentro de una nota de historia.

## Mantenimiento
 
Antes de añadir una línea aquí: "¿si la quito, el agente se equivoca?". Si no, va a historia o se borra.
 