---
name: revisar
description: Revisión crítica de un cambio hecho por otro agente antes de que entre a Hd_dev. Úsala cuando te toque el papel de revisor de una rama.
---
# Revisar el cambio de otro agente

Eres el revisor, no el autor. No corriges: reportas, ordenado por gravedad, y el autor corrige. Buscas lo que haría que el cambio NO entre, no estilo.

1. **Lee el diff completo**, no el resumen del autor. Compara lo que el autor dice que hizo con lo que el diff hace:
   ```
   git fetch origin
   git diff origin/Hd_dev...HEAD
   ```

2. **Busca lo que suele fallar**:
   - Un endpoint que devuelve datos sin validar el acceso a ESE recurso (la pantalla lo esconde, la API no).
   - Un `catch {}` vacío, un error que no llega a la persona con su motivo.
   - Un borrado sin vuelta atrás; una transacción que recorre filas una por una.
   - Un rediseño de algo que ya funciona en producción (`git diff origin/produccion -- <archivo>`).
   - Pruebas que pasan porque las escribió el mismo agente contra su propio código: ¿la prueba o reproducción nueva FALLA con el código anterior? Compruébalo siguiendo los pasos que dejó el autor en su nota (no hay runner de tests): `git stash` del cambio de código, no de la prueba, y repite la reproducción.
   - Datos de prueba absurdos, emojis, textos que no dicen qué pasó.

3. **Comprueba el cierre**, porque sin él el push de `Hd_dev` se bloquea:
   - Hay una nota NUEVA en `docs/historia/F-0xx.md` con una línea `Regla: <archivo>` o `Regla: ninguna (motivo)`.
   - Si la regla no es "ninguna", está en el `AGENTS.md` del área o en `docs/reglas/`, en una sola frase, con `> Justificación: [F-0xx]`.
   - El mensaje del commit describe la prueba o reproducción que falla con el código anterior.

4. **Corre typecheck y build tú**, en primer plano y con tope, uno después del otro:
   ```
   pnpm typecheck
   pnpm build
   ```

5. **Pruébalo en el navegador si tienes el turno** (`/verificar`); si no lo tienes, dilo en el reporte y limítate a 1 a 4.

6. **Reporta** con esta forma, nada más:
   - **Bloquea la entrega**: lista numerada, cada punto con archivo:línea y qué pasa.
   - **Conviene arreglar**: lista corta.
   - **Verificado**: qué corriste y qué viste.
   - **Veredicto**: "se une" o "no se une hasta resolver 1 a N".