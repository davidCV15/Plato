# Reglas de caja y turnos

> Justificación: [F-022](../../docs/historia/F-022.md)

La página `/caja` permite abrir caja (`cajas:write`), cerrar caja (`cajas:write`) y ver movimientos/arqueo (`cajas:read`). CAJERO y GERENTE tienen ambos permisos; MESERO y COCINA no tienen acceso. No se puede abrir una caja nueva si el usuario ya tiene una en estado ABIERTA.
