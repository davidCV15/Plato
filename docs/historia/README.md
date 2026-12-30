# Historia, nota por nota

Una nota por feature o incidente: qué pasó, mediciones, decisiones y por qué. Se leen bajo demanda (`grep -l "palabra" docs/historia/*.md`), nunca se cargan solas. Las reglas vigentes que salen de aquí van destiladas a `docs/reglas/`.

| Nota | Fecha | Qué fue |
|---|---|---|
| [F-001](F-001.md) | AAAA-MM-DD | Ejemplo: por qué todo endpoint valida el acceso al recurso que devuelve. |
| [F-002](F-002.md) | AAAA-MM-DD | Ejemplo: la primera ola de agentes en paralelo y lo que dejó en reglas. |
| [F-003](F-003.md) | AAAA-MM-DD | Adaptación de entorno-agentes a OpenCode: AGENTS.md, hook de Python vía plugin V2, subagente revisor. 
| [F-014](F-014.md) | 2026-12-27 | El hook de bloqueos bloquea de verdad, entrega por merge local a Hd_dev y cierre obligatorio. |
| [F-014b](F-014b.md) | 2026-12-27 | El push de Hd_dev no puede comprobar el cierre si va encadenado a un merge: el hook lo bloquea. |
| [F-015](F-015.md) | 2026-12-27 | Un worktree preparado debe poder correr typecheck sin pasos manuales. |
| [F-016](F-016.md) | 2026-12-28 | Prueba de punta a punta del harness: comentario de verificación en `scripts/revisar-contexto.mjs`. |