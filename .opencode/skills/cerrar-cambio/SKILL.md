---
name: cerrar-cambio
description: Cierra un cambio antes de entregarlo a Hd_dev: nota de historia, regla del área (o "Regla: ninguna"), prueba que falla con el código anterior, verificación y entrega.
---
# Cerrar un cambio

Todo en el MISMO commit que cierra el trabajo; después nadie vuelve a hacerlo.
El hook bloquea el push de `Hd_dev` si falta la nota o la regla, así que este paso no se puede saltar.

1. **Nota de historia NUEVA** `docs/historia/F-0xx.md` (número consecutivo; `F-0xxb` si amplía una; nunca edites una vieja en su lugar) y su fila en `docs/historia/README.md`. Aquí va la narrativa, nunca en `AGENTS.md`. Plantilla:

   ```markdown
   # F-0xx: título corto

   - Qué pasó:
   - Medición:
   - Decisiones y por qué:
   - Prueba que falla con el código anterior:
   - Regla: <archivo donde quedó>   (o)   Regla: ninguna (motivo en una frase)
   ```

   La línea `Regla:` es obligatoria: el hook la lee.

2. **Regla**, si el cambio dejó un "siempre" o un "nunca": una frase con `> Justificación: [F-0xx]` en
   - `frontend/AGENTS.md`, `backend/AGENTS.md` o `packages/shared/AGENTS.md` si es de un área (se cargan solos al leer archivos de esa carpeta), o
   - `docs/reglas/<tema>.md` si es transversal (git, permisos, varios agentes).

   Si aplica a todo el proyecto, como máximo una línea en las convenciones de `AGENTS.md`. Si no dejó ninguna regla, escribe `Regla: ninguna (motivo)` en la nota y sigue.

3. **Prueba que FALLA con el código anterior**: di cuál es y cómo lo comprobaste.

4. **Pendientes** que quedaron, a `docs/PENDIENTES.md` (créalo si no existe).

5. **Si cambia una decisión cerrada**, actualiza la línea en `AGENTS.md` y la regla afectada; no acumules versiones contradictorias.

6. `node scripts/revisar-contexto.mjs`: si avisa, reorganiza antes de cerrar.

7. `pnpm typecheck` y `pnpm build` deben pasar.

8. Commit en español con Conventional Commits, sin coautores.

9. **Entrega**: sigue la sección "Entrega a Hd_dev" de `AGENTS.md`. Si el hook bloquea el push, falta algo de los pasos 1 a 2: complétalo, haz commit y repite el merge.