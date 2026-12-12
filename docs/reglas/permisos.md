# Reglas de permisos y ramas

> Justificación: [F-003](docs/historia/F-003.md)

## Ramas
- **`produccion`**, **`integracion`**, **`main`**, **`master`**: protegidas. Solo el líder del proyecto hace push/merge.
- **`desarrollo`**: rama base de worktrees y destino de PRs de agentes.
- **`agente/*`**, **`feature/*`**, **`fix/*`**: ramas de trabajo de agentes. Push libre.

## Commits
- **Sin `Co-Authored-By` de bots/asistentes** (Claude, Copilot, Codex, Gemini, Cursor, GitHub Actions, OpenCode, etc.). La autoría es de la persona.
- **Sin archivos `.env` ni claves escritas** en el commit. Van en `.env` local o gestor de secretos. Permitidos: `.env.example`, `backend/.env.example`, `frontend/.env.example`.
- **Convencional Commits** en español: `feat(mesas): ...`, `fix(pedidos): ...`, `docs(reglas): ...`.

## Base de datos
- **Producción es solo lectura**. Todo comando que la nombre debe ir con `PGOPTIONS='-c default_transaction_read_only=on'` y no puede reabrir escritura (`read write`, `default_transaction_read_only=off`, etc.).
- Base local y Docker Compose: sin restricción.

## PRs
- Los agentes **abren PR hacia `desarrollo`** con la plantilla de `.github/pull_request_template.md`.
- **No unen PRs** (`gh pr merge` bloqueado). Los une el líder tras leer el reporte del revisor.