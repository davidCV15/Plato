# Reglas para varios agentes a la vez

> Justificación: [F-002](docs/historia/F-002.md)

## Operación
- **Cada agente en su worktree**, con rama `agente/*` o `feature/*` sacada de `Hd_dev`. Un worktree nuevo lo prepara Orca según `orca.yaml`.
- **Máximo 4 workers simultáneos**. Los demás esperan a que uno termine.
- **Una sola app corriendo**: solo UN agente a la vez verifica en el navegador (Chrome DevTools / MCP). Quien vaya a verificar lo dice antes y avisa al terminar. Los demás se limitan a `pnpm typecheck` y `pnpm build`, uno después del otro.
- **La base local es compartida**: un agente puede crear lo que necesite con los datos de prueba, pero solo quien tiene el turno del navegador vuelve a sembrar o borra datos, y avisando.
- **Nadie espera para siempre**: typecheck, build y pruebas corren en PRIMER PLANO, nunca esperando el aviso de un proceso en segundo plano. El tope lo pone el coordinador, no el comando: en Windows `timeout N comando` no limita nada (solo espera). Si un worker pasa unos 10 minutos sin entregar o solo manda latidos:
  1. Leer su salida: `orca orchestration worker-read --dispatch <dispatch_id>` y `orca terminal read --terminal <handle> --screen --json`.
  2. Ver sus procesos: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine`.
  3. Destrabarlo: `orca terminal send --terminal <handle> --text "sigue" --enter --json`.
  4. Si no responde, relanzar en el mismo worktree con aviso de retomar.
- **Tras reinicio de Orca/equipo**: `orca orchestration worker-list` muestra `abandoned`; relanzar la misma tarea en el mismo worktree (el trabajo sin commit sigue ahí).
- En PowerShell 5.1 no existe `&&`: un comando por línea.
- **Un worktree preparado debe poder correr `pnpm typecheck` sin pasos manuales**: `scripts/preparar-worktree.mjs` instala, compila `@plato/shared` y genera el cliente de Prisma. Si hace falta un paso más, se añade al script, no se le pide al agente.

## Coordinador
- El coordinador corre en el repo principal, con `Hd_dev` abierta. Es el único que entrega a `Hd_dev`.
- Lanza workers con `orca orchestration worker-start --environment local --agent opencode --worktree new-child --name <nombre> --spec-file <spec.md>`.
- El spec de cada worker dice: "no entregues a `Hd_dev`; al terminar `/cerrar-cambio` en tu rama, reporta el nombre de tu rama".
- Recoge resultados con `orca orchestration worker-read --dispatch <dispatch_id>`.
- Envía correcciones al autor con `orca orchestration send --to dispatch:<dispatch_id> --subject "prueba" --body "..."`.

## Revisor crítico
- **Ningún cambio entra a `Hd_dev` sin que otro agente lo haya leído y probado.**
- Cuando un worker reporta, el coordinador lanza un agente revisor sobre el **mismo worktree** con `/revisar <rama>`.
- El revisor sigue el skill `revisar`: diff completo contra `origin/Hd_dev`, fallos típicos, cierre completo, typecheck y build, reporte en forma fija.
- **No corrige**: devuelve hallazgos al autor.
- Solo con veredicto "se une" el coordinador entrega.

## Cierre y entrega

> Justificación: [F-011](docs/historia/F-011.md), [F-014](docs/historia/F-014.md)

### Cierre: lo hace el worker, en su rama
- Ejecuta `/cerrar-cambio` en su rama `agente/*` o `feature/*`, ANTES de que su trabajo entre a `Hd_dev`. Nunca se hacen commits directamente en `Hd_dev`.
- `/cerrar-cambio` deja en un mismo commit:
  1. Nota NUEVA en `docs/historia/F-0xx.md`, con una línea `Regla: <archivo>` o `Regla: ninguna (motivo)`.
  2. Regla de una frase en el `AGENTS.md` del área (o en `docs/reglas/<tema>.md` si es transversal).
  3. Prueba o reproducción que falla con el código anterior, descrita en el mensaje del commit.
- El hook de bloqueos **sí** lo verifica: rechaza el push de `Hd_dev` si lo que sube toca código y falta la nota nueva o la regla (o la línea `Regla: ninguna`).

### Entrega: la hace el coordinador, una rama a la vez
En el repo principal, con el árbol limpio:
1. `git fetch origin`
2. `git pull --ff-only origin Hd_dev`
3. `git merge --no-ff <rama-del-worker> -m "chore(merge): integrar <rama-del-worker>"`
4. `git push origin Hd_dev`

- Si el merge da conflicto: `git merge --abort` y devolver la rama al autor con la orden de ejecutar `git merge origin/Hd_dev`, resolver, repetir `pnpm typecheck` y `pnpm build`, y reportar de nuevo. El coordinador no resuelve conflictos ajenos.
- Si el hook bloquea el push, falta algo del cierre: devolver la rama al autor con el motivo.
- Si el repo principal tiene cambios sin guardar o aparece `index.lock`, no tocarlos ni borrar el lock: avisar al líder.
- Tras cada push, los workers que siguen trabajando hacen `git merge origin/Hd_dev` antes de entregar.
- Cada paso va en su propio comando: el hook no deja encadenar el merge con el push de `Hd_dev`.

## Bloqueos del harness
Los bloqueos son del harness, no de la memoria del agente: el plugin `.opencode/plugins/bloqueos` ejecuta `.opencode/hooks/bloqueos.py` antes de cada comando de shell, y `opencode.jsonc` añade una segunda capa de permisos.

- Bloquean: push a ramas protegidas o desde ellas; push forzado a `Hd_dev`; push de `Hd_dev` sin el cierre del cambio; merge de PR; comandos contra la base de producción sin solo lectura (`PGOPTIONS='-c default_transaction_read_only=on'`); commits con `Co-Authored-By` de asistentes o bots; commits con claves o archivos `.env`.
- Necesitan `python3` en el PATH. Si falta, o si la autoprueba del hook falla, el plugin bloquea TODOS los comandos con un aviso.
- Un bloqueo nuevo lleva su prueba en `.opencode/hooks/test_bloqueos.py`, que muestra que bloquea y que lo de todos los días pasa. Se corren con `python3 -m unittest discover -s .opencode/hooks -p "test_*.py"`.