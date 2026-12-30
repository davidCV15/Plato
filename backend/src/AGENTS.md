# Reglas de backend

> Justificación: [F-001](../../docs/historia/F-001.md)

## Permisos y acceso

- **Validación doble**: toda restricción por rol se valida en backend y en frontend; el mensaje del backend llega tal cual a la interfaz.
- **Todo endpoint que devuelve datos de un recurso valida el acceso a ESE recurso**, aunque la pantalla ya lo esconda.