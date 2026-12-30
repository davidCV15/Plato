# Reglas de CI

> Justificación: [F-018](../../docs/historia/F-018.md)

Los jobs de CI que ejecutan pruebas del hook o scripts de contexto deben tener un `timeout-minutes` y ejecutar archivos `.mjs` con `node`, nunca con `bash`.
