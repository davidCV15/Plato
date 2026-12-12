# AGENTS.md

## Repo

Monorepo pnpm (Node >=22) para **Plato**, gestión integral de restaurantes.

- `frontend` — Next.js 16 (App Router) + Tailwind CSS 4. Corre en `:3000`. Alias `@/*` → `src/*`.
- `backend` — Express 5 + TypeScript. Corre en `:4000`. `src/app.ts` arma la app; `src/index.ts` la arranca.
- `packages/shared` — `@plato/shared`: tipos, esquemas Zod y etiquetas compartidas. Se compila a `dist/` (CommonJS); `dist/` no se commitea.
- `docs/architecture.md` — decisiones técnicas y roadmap. El `README.md` es la especificación del producto.

Estado actual: **MVP backend completo** (Fase 1). Prisma 5.22.0 + PostgreSQL schema implementado con 14 modelos y 8 enums. Seed con 8 usuarios, 6 categorías, 24 productos, 10 mesas. API usa Prisma (no datos en memoria). Frontend aún usa demo-data como fallback. Sin tests.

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

## Convenciones de código

- Respuestas de API: `{ data, meta? }`; errores: `{ error: { code, message, details? } }`.
- Valida entradas con los esquemas Zod de `@plato/shared`. En rutas, lanza `HttpError` (`src/lib/http-error.ts`); el middleware central formatea la respuesta.
- Rutas versionadas bajo `/api/v1`; `/health` queda fuera del prefijo.
- UI, comentarios, docs y textos visibles en español. Identificadores técnicos en inglés cuando sea natural (`source`, `id`).
- Comillas dobles, Prettier `printWidth: 100`. No agregues ESLint sin acordarlo: no está configurado.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/es/).

## Quirks del toolchain

- pnpm 12 configura builds permitidos en `pnpm-workspace.yaml` con `allowBuilds` (no `onlyBuiltDependencies`). Si `pnpm install` falla con `ERR_PNPM_IGNORED_BUILDS`, ejecuta `pnpm approve-builds --all`.
- TypeScript está fijado en `^5.9.3` en todos los paquetes; no lo subas a 7 sin validar Next/tsc. Next y React están pinneados exactos (`16.5.1`, `19.3.1`); no los actualices sin necesidad.
- En Windows/PowerShell, pnpm escribe advertencias en stderr y PowerShell las muestra como `NativeCommandError` aunque el comando haya funcionado. Confirma con el exit code y la salida real.
- No commitees `.env`, `dist/`, `.next/` ni `node_modules/`.

## Varios agentes a la vez

- **Un agente por worktree**, ramas `agente/*` o `feature/*` desde `Hd_dev`.
- **Máximo 4 workers simultáneos** (ver `docs/reglas/varios-agentes.md`).
- **Un solo agente usa el navegador** a la vez; los otros: `pnpm typecheck && pnpm build`.
- **Tope 10 min** sin entregar → se lee su terminal y se destraba o relanza.
- **Revisor crítico** aparte: lee diff completo, corre typecheck/build, reporta en forma fija; no corrige.
- **Cierre atómico** (`/cerrar-cambio`): nota de historia + regla de área + prueba que falla con código anterior, todo en un commit.
- **PR hacia `Hd_dev`**; no une ni hace push a `integracion`/`produccion`/`main`/`master` (bloqueado por hook).

## 🔴 Workflow OBLIGATORIO tras merge a Hd_dev

**Después de CADA merge a `Hd_dev` (feature → Hd_dev), ANTES de push, ejecuta:**

```bash
/cerrar-cambio
```

El skill te pedirá los 3 artefactos del cierre atómico:
1. **Nota de historia** → `docs/historia/F-0xx.md` (qué pasó, mediciones, decisiones, por qué)
2. **Regla de área** → `docs/reglas/<area>.md` (1 frase por regla, cita nota `> Justificación: [F-0xx]`)
3. **Prueba que falla con código anterior** → documentada en el commit message

**No hagas push a `Hd_dev` sin haber completado `/cerrar-cambio`.**
El hook de bloqueos NO revisa esto — es responsabilidad del agente.

**Checklist rápido:**
- [ ] `/cerrar-cambio` ejecutado
- [ ] Historia creada en `docs/historia/`
- [ ] Regla creada en `docs/reglas/`
- [ ] Commit incluye los 3 artefactos
- [ ] `pnpm typecheck && pnpm build` pasan
- [ ] Push a `origin Hd_dev`

## Estructura de la documentación

- `AGENTS.md` (este archivo): contexto que aplica en **toda sesión**. Corto (≤200 líneas / 20k chars). La pregunta para cada línea: "¿si la quito, el agente se equivoca?". Si no, va a `docs/historia/` o se borra.
- `docs/historia/F-0xx.md`: una nota por feature/incidente (qué pasó, mediciones, decisiones, por qué). Se leen bajo demanda (`grep`), nunca se cargan solas.
- `docs/reglas/<area>.md`: reglas vigentes destiladas de la historia. Una frase por regla, citando la nota (`> Justificación: [F-0xx]`). Con sus `paths:` al principio.
- `docs/reglas/varios-agentes.md`, `docs/reglas/permisos.md`: reglas transversales de operativa y git.
- `docs/PENDIENTES.md`: cosas que quedaron abiertas (se crea si hace falta).
- `scripts/revisar-contexto.sh`: avisa si `AGENTS.md` o alguna regla pasa del tope. Correr antes de cerrar cambios.