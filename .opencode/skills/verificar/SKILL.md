---
name: verificar
description: Procedimiento obligatorio antes de decir "verificado": typecheck honesto, pruebas, navegador y base de datos.
---
# Verificar un cambio

1. **Typecheck honesto y pruebas**, en primer plano y con tiempo máximo:
   ```bash
   pnpm typecheck
   ```
   (No hay runner de tests en este repo; no inventes uno sin pedirlo.)

2. **Probar en el navegador** con las herramientas de Chrome DevTools (MCP), como lo haría una persona: clics, no llamadas a la API. Consola con 0 errores. Mirar la pantalla del OTRO lado (segundo usuario, segunda pestaña).

3. **Probar con los tipos incómodos** del dominio (mesas, pedidos, estados de pago, lo que en este repo suela romperse).

4. **Comprobar en la base** que lo que dice la pantalla es lo que quedó guardado, con SQL que compare antes y después. (Actualmente sin base de datos; usar datos en memoria.)

5. **No dejar datos de prueba absurdos** (emojis, nombres de 50 caracteres): rompen pantallas que en producción se ven bien.

6. **Al medir en desarrollo**, recordar que React duplica efectos: contar endpoints distintos, no peticiones.

7. **Verificar build completo**:
   ```bash
   pnpm build
   ```