# AGENTS.md

## Repo

Monorepo pnpm (Node >=22) para **Plato**, gestión integral de restaurantes.

- `apps/web` — Next.js 16 (App Router) + Tailwind CSS 4. Corre en `:3000`. Alias `@/*` → `src/*`.
- `apps/api` — Express 5 + TypeScript. Corre en `:4000`. `src/app.ts` arma la app; `src/index.ts` la arranca.
- `packages/shared` — `@plato/shared`: tipos, esquemas Zod y etiquetas compartidas. Se compila a `dist/` (CommonJS); `dist/` no se commitea.
- `docs/architecture.md` — decisiones técnicas y roadmap. El `README.md` es la especificación del producto.

Estado actual: **sin base de datos ni tests**. La API usa datos en memoria (`apps/api/src/data/mesas.ts`) y la web tiene un respaldo duplicado (`apps/web/src/lib/demo-data.ts`). Si cambias mesas/estados, actualiza ambos lados hasta que exista persistencia.

## Comandos

```bash
pnpm install
pnpm dev            # build de shared + shared/api/web en paralelo
pnpm dev:web        # build de shared + solo web
pnpm dev:api        # build de shared + solo API
pnpm build          # build topológico: shared -> api/web
pnpm typecheck      # tsc en los 3 paquetes
pnpm format         # Prettier (no hay ESLint)
pnpm start:web      # requiere pnpm build previo
pnpm start:api      # requiere pnpm build previo
```

Verificación mínima antes de cerrar un cambio: `pnpm typecheck` y `pnpm build` (ambos deben pasar). No hay runner de tests; no inventes uno sin pedirlo.

### Gotcha: `@plato/shared` debe estar compilado

API y web importan `dist/` de `@plato/shared`, no su código fuente. Por eso:

- En un clon limpio, corre `pnpm build` antes de `pnpm typecheck` (typecheck no compila shared).
- `pnpm --filter @plato/api dev` o `...web dev` por sí solos fallan si shared nunca se compiló. Usa los scripts raíz o compila shared primero.
- Tras editar `packages/shared`, reconstruye. `pnpm dev` ya deja un `tsc --watch`, pero si corres solo un app, haz `pnpm --filter @plato/shared build`.
- Shared emite CJS vía `tsc`; no cambies a source-only/ESM sin ajustar ambos consumidores.

## Entorno

- Cada app carga su propio `.env`: `apps/api/.env` (dotenv sobre su cwd) y `apps/web/.env` (Next). El `.env` de la raíz es solo para Docker Compose.
- Sin `.env`, los defaults funcionan: API en `:4000` y web apuntando a `http://localhost:4000`.
- `CORS_ORIGIN` de la API debe incluir el origen de la web (`http://localhost:3000`); acepta lista separada por comas.
- La web consulta la API del lado del servidor (`API_URL`) con timeout de 2.5 s y **cae a datos demo si falla**. Ver el aviso "datos de demostración" es comportamiento esperado, no un bug. La página es `force-dynamic`.
- No hay Docker ni PostgreSQL corriendo por defecto; `docker-compose.yml` (Postgres 17 + Adminer) es para la fase de persistencia. Prisma aún no está instalado.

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
