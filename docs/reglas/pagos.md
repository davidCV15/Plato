# Reglas de pagos y facturación

> Justificación: [F-019](../../docs/historia/F-019.md)

La página `/pagos` permite registrar pagos (`pagos:write`), generar facturas (`facturas:write`) y cerrar mesas de forma atómica (ambos permisos). CAJERO y GERENTE tienen ambos permisos; MESERO y COCINA no tienen acceso.
