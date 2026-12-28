# Reglas de permisos y ramas

> Justificación: [F-003](docs/historia/F-003.md), [F-014](docs/historia/F-014.md)

## Ramas
- **`produccion`**, **`integracion`**, **`main`**, **`master`**: protegidas. Los agentes no hacen push ni merge. Los PR hacia ellas los abre y los une el líder del proyecto, a mano.
- **`Hd_dev`**: rama base. Los agentes entran por merge local y es lo único que suben, solo al entregar un cambio cerrado. Sin push forzado.
- **`agente/*`**, **`feature/*`**, **`fix/*`**, **`feature/Hd_dev/<nombre>`**: ramas de trabajo que nacen de `Hd_dev`. Push libre.

## Commits
- **Sin `Co-Authored-By` de bots/asistentes** (Claude, Copilot, Codex, Gemini, Cursor, GitHub Actions, OpenCode, etc.). La autoría es de la persona.
- **Sin archivos `.env` ni claves escritas** en el commit. Van en `.env` local o gestor de secretos. Permitidos: `.env.example`, `backend/.env.example`, `frontend/.env.example`.
- **Conventional Commits** en español: `feat(mesas): ...`, `fix(pedidos): ...`, `docs(reglas): ...`.

## Base de datos
- **Producción es solo lectura**. Todo comando que la nombre debe ir con `PGOPTIONS='-c default_transaction_read_only=on'` y no puede reabrir escritura (`read write`, `default_transaction_read_only=off`, etc.).
- Base local y Docker Compose: sin restricción.

## Entrega
- Flujo: `agente/*` o `feature/*` -> merge local -> `Hd_dev` -> PR manual del líder -> `integracion` -> `produccion`.
- Los agentes no abren ni unen PRs (`gh pr merge` bloqueado). El líder usa la plantilla `.github/pull_request_template.md` en sus PR.
- El push de `Hd_dev` se bloquea si lo que sube toca código y no trae nota nueva en `docs/historia/` y regla (o `Regla: ninguna` en la nota).

## Verificación del harness
- Todo cambio en `.opencode/plugins/bloqueos/`, `.opencode/hooks/` u `opencode.jsonc` se prueba con una orden que SOLO ese bloqueo pueda detener (por ejemplo `echo x app.abc123.us-east-1.rds.amazonaws.com`, que el hook bloquea y los permisos no). Un error de git o una respuesta del modelo no prueban nada: el bloqueo pudo no ejecutarse.
- Un bloqueo que falla en silencio es peor que ninguno: el plugin hace una autoprueba al cargar y, si falla, bloquea todos los comandos con un aviso.