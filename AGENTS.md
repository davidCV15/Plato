# AGENTS.md

Contexto mínimo para cualquier agente de código. Solo lo que aplica en toda
sesión; el resto se lee bajo demanda (ver "Mapa de la documentación").

## Reglas críticas (léelas primero)

1. Nunca hagas push a `integracion`, `produccion`, `main` ni `master`. Nunca
   unas un PR (`gh pr merge`) ni escribas en producción. Los PR hacia
   `produccion` los abre el líder del proyecto, a mano.
2. Haz commit solo en la rama de tu worktree: `agente/*`, `feature/*` o la que le asigne
   Orca (por ejemplo `davidCV15/<nombre>`). A `Hd_dev` entras solo por la sección "Entrega a
   Hd_dev", y es lo único que se sube. Nunca uses push forzado. Para cualquier otro commit
   o push fuera de este flujo, pregunta antes.
3. No entregues sin cerrar el cambio: nota nueva en `docs/historia/F-0xx.md` y
   regla del área (o la línea `Regla: ninguna (motivo)` en la nota). Si falta,
   el hook bloquea el push de `Hd_dev`.
4. Un cambio no está terminado hasta que `pnpm typecheck` y `pnpm build` pasen.
5. No digas "verificado" sin comprobarlo en el navegador y confirmar que no
   estás viendo datos demo.
6. Nada falla en silencio: una operación reintenta o informa el motivo. Un
   `catch {}` vacío es un bug.
7. No borres datos ni archivos sin un camino de vuelta (migración reversible,
   copia o commit previo).
8. Antes de editar en `frontend/src/`, `backend/src/` o `packages/shared/src/`, lee un
   archivo de esa carpeta: su `AGENTS.md` con las reglas del área se carga solo.
   Si no lo ves en tu contexto, ábrelo.

## Qué es este repo

Plato: gestión integral de restaurantes. Monorepo pnpm (Node >=22).

- `frontend`: Next.js 16 (App Router) + Tailwind CSS 4, puerto 3000. Alias `@/*` -> `src/*`.
- `backend`: Express 5 + TypeScript, puerto 4000. `src/app.ts` arma la app; `src/index.ts` la arranca.
- `packages/shared` (`@plato/shared`): tipos, esquemas Zod y etiquetas. Compila a `dist/` (CommonJS).
- `docs/architecture.md`: decisiones técnicas, roadmap y estado actual. `README.md`: especificación del producto.

## Comandos

```bash
pnpm install
pnpm dev              # build de shared + shared/backend/frontend en paralelo
pnpm dev:frontend     # build de shared + solo frontend
pnpm dev:backend      # build de shared + solo backend
pnpm build            # build topológico: shared -> backend/frontend
pnpm typecheck        # tsc en los 3 paquetes
pnpm format           # Prettier (no hay ESLint)
pnpm start:frontend   # requiere pnpm build previo
pnpm start:backend    # requiere pnpm build previo

# Prisma (backend)
pnpm --filter @plato/backend prisma:generate        # genera cliente
pnpm --filter @plato/backend prisma:migrate         # migraciones dev
pnpm --filter @plato/backend prisma:migrate:deploy  # migraciones prod
pnpm --filter @plato/backend prisma:seed            # datos demo
pnpm --filter @plato/backend prisma:studio          # GUI de la BD
pnpm --filter @plato/backend db:reset               # reset de la BD (cuidado)
```

No hay runner de tests. No inventes uno sin pedirlo.

## Gotcha: @plato/shared debe estar compilado

API y web importan `dist/` de `@plato/shared`, no su código fuente. Por eso:

- En un clon limpio, corre `pnpm build` antes de `pnpm typecheck` (typecheck no compila shared).
- `pnpm --filter @plato/backend dev` o `...frontend dev` por sí solos fallan si shared nunca se compiló. Usa los scripts raíz o compila shared primero.
- Tras editar `packages/shared`, reconstruye: `pnpm --filter @plato/shared build`.
  (`pnpm dev` ya deja un `tsc --watch`, pero si corres solo una app, hazlo a mano.)
- Shared emite CJS vía `tsc`. No cambies a source-only/ESM sin ajustar ambos consumidores.

## Entorno

- Cada app carga su propio `.env`: `backend/.env` y `frontend/.env`. El `.env` de la raíz es solo para Docker Compose.
- Sin `.env`, los defaults funcionan: API en :4000 y web apuntando a `http://localhost:4000`.
- `CORS_ORIGIN` de la API debe incluir el origen de la web (`http://localhost:3000`); acepta lista separada por comas.
- La web consulta la API del lado del servidor (`API_URL`) con timeout de 2.5 s y cae a datos demo si falla. Ver el aviso "datos de demostración" es comportamiento esperado, no un bug.
- Docker y PostgreSQL no corren por defecto: `docker-compose.yml` (Postgres 17 + Adminer) levanta la BD.

## Flujo de ramas

| Rama | Uso |
| --- | --- |
| `agente/*`, `feature/*`, `<usuario>/<nombre>` (ramas de Orca) | Tu trabajo. Nacen de `Hd_dev`. |
| `Hd_dev` | Rama base. Recibe el merge local de tu rama y es lo único que se sube. |
| `integracion` | Lo aprobado se junta aquí antes de salir. Solo el líder. |
| `produccion` | Versión desplegada. Los PR hacia ella los abre el líder a mano. |
| `main` / `master` | Protegidas. Los agentes no las tocan. |

## Convenciones

- Commits en español con Conventional Commits y el área: `fix(permisos): ...`. Sin coautores de IA ni externos.
- Toda regla nueva lleva una prueba que FALLA con el código anterior. Como no hay runner de tests, documenta en la nota de historia los pasos o el comando que reproducen el fallo.
- Lo que ya funciona en producción no se rediseña: antes de tocarlo, `git diff origin/produccion -- <archivo>`.
- Medir antes de optimizar: perfil en el navegador, `EXPLAIN` y conteo de consultas.
- Sin emojis en código, documentación ni commits.
- No commitees claves, `.env`, `dist/`, `.next/` ni `node_modules/`.

## Convenciones de código

- Respuestas de API: `{ data, meta? }`. Errores: `{ error: { code, message, details? } }`.
- Valida entradas con los esquemas Zod de `@plato/shared`. En rutas, lanza `HttpError` (`src/lib/http-error.ts`); el middleware central formatea la respuesta.
- Rutas bajo `/api/v1`; `/health` queda fuera del prefijo.
- UI, comentarios, docs y textos visibles en español. Identificadores técnicos en inglés cuando sea natural.
- Comillas dobles, Prettier `printWidth: 100`. No agregues ESLint sin acordarlo.

## Quirks del toolchain

- pnpm 12 declara builds permitidos en `pnpm-workspace.yaml` con `allowBuilds`. Ante `ERR_PNPM_IGNORED_BUILDS`: `pnpm approve-builds --all`.
- TypeScript fijado en ^5.9.3; no subir a 7 sin validar. Next 16.5.1 y React 19.3.1 exactos.
- El shell del agente es Windows PowerShell 5.1: encadena comandos con `;` (no existe `&&`), no hay `bash` ni `sh`; los scripts del repo van en Node (`node archivo.mjs`).
- Las advertencias de pnpm salen como `NativeCommandError` en PowerShell. Confirma con el exit code.
- En PowerShell 5.1 no escribas archivos del repo con `>`, `Out-File` ni `Set-Content` (generan UTF-16 o ANSI y rompen las tildes); usa las herramientas de edición de OpenCode.

## Varios agentes a la vez

- Un agente por worktree, en ramas `agente/*` o `feature/*` desde `Hd_dev`. Máximo 4 workers simultáneos.
- Solo un agente usa el navegador a la vez; los demás usan `pnpm typecheck` y `pnpm build`.
- Pruebas en primer plano con tiempo máximo. Tras 10 min sin entregar, se lee su terminal y se destraba o relanza.
- Un revisor crítico aparte (`/revisar`) lee el diff completo, corre typecheck y build, y reporta en formato fijo. No corrige. Ningún cambio entra a `Hd_dev` sin su veredicto "se une".
- Detalle: `docs/reglas/varios-agentes.md`.

## Cierre de un cambio (obligatorio, antes de entregar)

Ejecuta `/cerrar-cambio` en tu rama `agente/*` o `feature/*` (lee
`.opencode/skills/cerrar-cambio/SKILL.md` y sigue sus pasos). En un mismo commit:

1. Nota NUEVA en `docs/historia/F-0xx.md` (qué pasó, mediciones, decisiones, por qué),
   con una línea `Regla: <archivo>` o `Regla: ninguna (motivo)`.
2. Regla de una frase en el `AGENTS.md` del área (o `docs/reglas/<tema>.md` si es
   transversal), con `> Justificación: [F-0xx]`.
3. Prueba o reproducción que falla con el código anterior, descrita en el mensaje del commit.
4. `pnpm typecheck` y `pnpm build` pasan.
5. `node scripts/revisar-contexto.mjs` sin avisos.

## Entrega a Hd_dev (después del cierre)

Solo con el cierre completo. El hook bloquea el push de `Hd_dev` si falta la nota
o la regla, y bloquea cualquier push forzado.

- **Si tu tarea viene de un coordinador** (spec de Orca): no entregas tú. Al terminar
  `/cerrar-cambio`, reporta el nombre de tu rama. El coordinador hace el merge, de uno en uno.
- **Si trabajas solo, sin coordinador**, entrega así:
  1. En tu worktree: `git fetch origin` y `git merge origin/Hd_dev`. Resuelve
     conflictos y repite `pnpm typecheck` y `pnpm build`.
  2. `git worktree list` muestra qué checkout tiene `Hd_dev` abierta. Si ninguno la tiene abierta, haz `git switch Hd_dev` en tu propio checkout, con el árbol limpio, y entrega desde ahí.
  3. Desde ese checkout, con el árbol limpio: `git -C <ruta> pull --ff-only origin Hd_dev`,
     luego `git -C <ruta> merge --no-ff <tu-rama>`, luego `git -C <ruta> push origin Hd_dev`.
  4. Si ese checkout tiene cambios sin guardar, o aparece `index.lock`, no los toques
     ni borres el lock: avisa.
     
 - **Cada paso de la entrega va en su propio comando**: el hook no deja encadenar `merge`, `commit` ni `pull` con el push de `Hd_dev`, porque comprueba el cierre antes de que corra nada.

## Mapa de la documentación

Cuando aquí aparezca `/<nombre>`, lee `.opencode/skills/<nombre>/SKILL.md` y sigue sus pasos.

| Qué | Dónde | Cuándo se lee |
| --- | --- | --- |
| Lo que aplica en toda sesión | `AGENTS.md` | Siempre. Tope: 200 líneas / 20.000 caracteres |
| Reglas de un área, una frase cada una | `frontend/src/AGENTS.md`, `backend/src/AGENTS.md`, `packages/shared/src/AGENTS.md` | Se cargan solas al leer archivos de esa carpeta |
| Reglas transversales (git, permisos, varios agentes) | `docs/reglas/<tema>.md` | Al trabajar en paralelo o con git |
| Historia de cada feature o incidente | `docs/historia/F-0xx.md` | Con grep, cuando hace falta el porqué |
| Procedimientos de varios pasos | `.opencode/skills/<nombre>/SKILL.md` | Al invocar `/<nombre>` |
| Estado actual y pendientes | `docs/architecture.md`, `docs/PENDIENTES.md` | Bajo demanda |

Prohibido: narrativa en este archivo, una regla en dos archivos, reglas
vigentes solo dentro de una nota de historia.

## Mantenimiento

Antes de añadir una línea aquí: "si la quito, el agente se equivoca?". Si no,
va a historia o se borra.