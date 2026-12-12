import { PrismaClient, RolUsuario, EstadoMesa } from "@prisma/client";
import { hash } from "crypto";

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  // Simple hash para desarrollo; en producción usar bcrypt/argon2
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "plato-salt-2024");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function main() {
  console.log("🌱 Iniciando seed...");

  // Limpiar datos existentes (orden por FK)
  await prisma.movimientoCaja.deleteMany();
  await prisma.caja.deleteMany();
  await prisma.factura.deleteMany();
  await prisma.pago.deleteMany();
  await prisma.detallePedido.deleteMany();
  await prisma.pedido.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.categoria.deleteMany();
  await prisma.mesa.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.configuracion.deleteMany();
  await prisma.auditoria.deleteMany();

  // ============================================
  // USUARIOS
  // ============================================
  const passwordHash = await hashPassword("123456");

  const admin = await prisma.usuario.create({
    data: {
      email: "admin@plato.local",
      nombre: "Administrador",
      passwordHash,
      rol: RolUsuario.ADMIN,
    },
  });

  const gerente = await prisma.usuario.create({
    data: {
      email: "gerente@plato.local",
      nombre: "Gerente",
      passwordHash,
      rol: RolUsuario.GERENTE,
    },
  });

  const cajero = await prisma.usuario.create({
    data: {
      email: "cajero@plato.local",
      nombre: "Cajero",
      passwordHash,
      rol: RolUsuario.CAJERO,
    },
  });

  const mesero1 = await prisma.usuario.create({
    data: {
      email: "laura@plato.local",
      nombre: "Laura",
      passwordHash,
      rol: RolUsuario.MESERO,
    },
  });

  const mesero2 = await prisma.usuario.create({
    data: {
      email: "andres@plato.local",
      nombre: "Andrés",
      passwordHash,
      rol: RolUsuario.MESERO,
    },
  });

  const mesero3 = await prisma.usuario.create({
    data: {
      email: "camila@plato.local",
      nombre: "Camila",
      passwordHash,
      rol: RolUsuario.MESERO,
    },
  });

  const cocina1 = await prisma.usuario.create({
    data: {
      email: "cocina@plato.local",
      nombre: "Cocina Principal",
      passwordHash,
      rol: RolUsuario.COCINA,
    },
  });

  console.log("✅ Usuarios creados");

  // ============================================
  // CONFIGURACIÓN
  // ============================================
  await prisma.configuracion.createMany({
    data: [
      { clave: "INVOICE_PREFIX", valor: "FAC", descripcion: "Prefijo para numeración de facturas" },
      { clave: "TAX_RATE", valor: "0.19", descripcion: "Tasa de impuesto (19%)" },
      { clave: "CURRENCY", valor: "USD", descripcion: "Moneda por defecto" },
      { clave: "TIMEZONE", valor: "America/Guayaquil", descripcion: "Zona horaria" },
    ],
  });

  console.log("✅ Configuración creada");

  // ============================================
  // CATEGORÍAS
  // ============================================
  const categorias = await prisma.categoria.createManyAndReturn({
    data: [
      { nombre: "Entradas", orden: 1 },
      { nombre: "Platos Fuertes", orden: 2 },
      { nombre: "Postres", orden: 3 },
      { nombre: "Bebidas", orden: 4 },
      { nombre: "Cócteles", orden: 5 },
      { nombre: "Café y Té", orden: 6 },
    ],
  });

  const catEntradas = categorias.find((c) => c.nombre === "Entradas")!;
  const catPlatos = categorias.find((c) => c.nombre === "Platos Fuertes")!;
  const catPostres = categorias.find((c) => c.nombre === "Postres")!;
  const catBebidas = categorias.find((c) => c.nombre === "Bebidas")!;
  const catCockteles = categorias.find((c) => c.nombre === "Cócteles")!;
  const catCafe = categorias.find((c) => c.nombre === "Café y Té")!;

  console.log("✅ Categorías creadas");

  // ============================================
  // PRODUCTOS
  // ============================================
  await prisma.producto.createMany({
    data: [
      // Entradas
      { nombre: "Ceviche Mixto", descripcion: "Pescado, camarón, concha, cebolla, cilantro, limón", precio: 12.5, categoriaId: catEntradas.id },
      { nombre: "Encebollado", descripcion: "Pescado, yuca, cebolla, cilantro, limón", precio: 9.0, categoriaId: catEntradas.id },
      { nombre: "Empanadas de Viento (3 unid.)", descripcion: "Queso, azúcar", precio: 4.5, categoriaId: catEntradas.id },
      { nombre: "Chifles con Guacamole", descripcion: "Plátano verde frito, guacamole casero", precio: 6.0, categoriaId: catEntradas.id },

      // Platos Fuertes
      { nombre: "Seco de Chivo", descripcion: "Chivo, arroz, menestra, ensalada, plátano maduro", precio: 16.0, categoriaId: catPlatos.id },
      { nombre: "Arroz con Menestra y Carne Asada", descripcion: "Arroz, menestra, carne, ensalada, maduro", precio: 13.5, categoriaId: catPlatos.id },
      { nombre: "Filete de Pescado a la Plancha", descripcion: "Pescado fresco, arroz, ensalada, papas", precio: 15.0, categoriaId: catPlatos.id },
      { nombre: "Pollo a la Brasa (1/2)", descripcion: "Pollo, papas fritas, ensalada", precio: 14.0, categoriaId: catPlatos.id },
      { nombre: "Lomo Saltado", descripcion: "Lomo, cebolla, tomate, papas fritas, arroz", precio: 17.0, categoriaId: catPlatos.id },
      { nombre: "Tallarines con Pollo", descripcion: "Tallarines, pollo, verduras, salsa de soja", precio: 12.0, categoriaId: catPlatos.id },

      // Postres
      { nombre: "Tres Leches", descripcion: "Bizcocho bañado en tres leches, merengue", precio: 5.5, categoriaId: catPostres.id },
      { nombre: "Flan de Huevo", descripcion: "Flan casero, caramelo", precio: 4.0, categoriaId: catPostres.id },
      { nombre: "Helado de Vainilla (2 bolas)", descripcion: "Helado artesanal", precio: 4.5, categoriaId: catPostres.id },

      // Bebidas
      { nombre: "Jugo Natural (500ml)", descripcion: "Naranja, maracuyá, mora, piña, tomate de árbol", precio: 3.5, categoriaId: catBebidas.id },
      { nombre: "Gaseosa (350ml)", descripcion: "Coca-Cola, Sprite, Fanta", precio: 2.0, categoriaId: catBebidas.id },
      { nombre: "Agua Mineral (500ml)", descripcion: "Con gas / Sin gas", precio: 1.5, categoriaId: catBebidas.id },
      { nombre: "Cerveza Nacional (330ml)", descripcion: "Pilsener, Club", precio: 3.0, categoriaId: catBebidas.id },

      // Cócteles
      { nombre: "Mojito", descripcion: "Ron, menta, lima, azúcar, soda", precio: 7.0, categoriaId: catCockteles.id },
      { nombre: "Cuba Libre", descripcion: "Ron, cola, lima", precio: 6.0, categoriaId: catCockteles.id },
      { nombre: "Margarita", descripcion: "Tequila, cointreau, lima", precio: 8.0, categoriaId: catCockteles.id },

      // Café y Té
      { nombre: "Café Americano", descripcion: "Café de grano ecuatoriano", precio: 2.5, categoriaId: catCafe.id },
      { nombre: "Café con Leche", descripcion: "Café, leche vaporizada", precio: 3.0, categoriaId: catCafe.id },
      { nombre: "Té de Hierbas", descripcion: "Manzanilla, menta, hierbaluisa", precio: 2.5, categoriaId: catCafe.id },
    ],
  });

  console.log("✅ Productos creados");

  // ============================================
  // MESAS (iguales a demo-data.ts)
  // ============================================
  const mesas = await prisma.mesa.createManyAndReturn({
    data: [
      { numero: 1, capacidad: 2, zona: "Salón", estado: EstadoMesa.OCUPADA, meseroId: mesero1.id },
      { numero: 2, capacidad: 4, zona: "Salón", estado: EstadoMesa.LIBRE },
      { numero: 3, capacidad: 4, zona: "Salón", estado: EstadoMesa.POR_COBRAR, meseroId: mesero2.id },
      { numero: 4, capacidad: 6, zona: "Terraza", estado: EstadoMesa.RESERVADA },
      { numero: 5, capacidad: 2, zona: "Terraza", estado: EstadoMesa.OCUPADA, meseroId: mesero1.id },
      { numero: 6, capacidad: 8, zona: "Salón", estado: EstadoMesa.LIBRE },
      { numero: 7, capacidad: 4, zona: "Barra", estado: EstadoMesa.OCUPADA, meseroId: mesero3.id },
      { numero: 8, capacidad: 2, zona: "Barra", estado: EstadoMesa.LIBRE },
      { numero: 9, capacidad: 6, zona: "Terraza", estado: EstadoMesa.POR_COBRAR, meseroId: mesero2.id },
      { numero: 10, capacidad: 4, zona: "Salón", estado: EstadoMesa.FUERA_DE_SERVICIO },
    ],
  });

  console.log("✅ Mesas creadas");

  console.log("🎉 Seed completado exitosamente");
  console.log("");
  console.log("Usuarios de prueba (password: 123456):");
  console.log("  - admin@plato.local (ADMIN)");
  console.log("  - gerente@plato.local (GERENTE)");
  console.log("  - cajero@plato.local (CAJERO)");
  console.log("  - laura@plato.local (MESERO)");
  console.log("  - andres@plato.local (MESERO)");
  console.log("  - camila@plato.local (MESERO)");
  console.log("  - cocina@plato.local (COCINA)");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });