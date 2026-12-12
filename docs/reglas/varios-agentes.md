# Reglas para varios agentes a la vez

> Justificación: [F-002](docs/historia/F-002.md)

## Operación
- **Máximo 4 workers simultáneos**. Los demás esperan a que uno termine.
- **Un solo agente verifica en navegador** (Chrome DevTools / MCP). Los otros se limitan a `pnpm typecheck && pnpm build`.
- **Tope de 10 minutos** por espera sin entregar. Si un worker pasa el tope:
  1. Leer su terminal: `orca terminal read --terminal <handle> --screen --json`
  2. Destrablo con `orca terminal send --terminal <handle> --text "sigue" --enter --json`
  3. Si no responde, relanzar en el mismo worktree con aviso de retomar.
- **Tras reinicio de Orca/equipo**: `orca orchestration worker-list` muestra `abandoned`; relanzar la misma tarea en el mismo worktree (el trabajo sin commit sigue ahí).

## Coordinador
- El coordinador corre en el repo principal (rama `desarrollo`).
- Lanza workers con `orca orchestration worker-start --environment local --agent opencode --worktree new-child --name <nombre> --spec-file <spec.md>`.
- Recoge resultados con `orca orchestration worker-read --dispatch <dispatch_id>`.
- Envía correcciones al autor con `orca orchestration send --to dispatch:<dispatch_id> --subject "prueba" --body "..."`.

## Revisor crítico
- Cuando un worker reporta, el coordinador lanza un agente revisor sobre el **mismo worktree** con `docs/orca/revision.md`.
- El revisor sigue `/revisar`: diff completo, busca fallos típicos, corre typecheck/build, reporta en forma fija.
- **No corrige**: devuelve hallazgos al autor.