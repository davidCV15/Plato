#!/usr/bin/env node
// Deja listo un worktree nuevo (Orca o `git worktree add`) para programar.
//
// Por qué existe: los .env no están en git y node_modules no se comparte entre
// worktrees, así que un worktree recién creado no compila ni corre pruebas.
// Copia los .env del repo principal (el primero de `git worktree list`), instala
// dependencias, compila @plato/shared (las apps importan su dist/) y genera el
// cliente de Prisma. Al terminar, `pnpm typecheck` debe pasar sin pasos manuales.
// No toca contenedores ni servicios: hay una sola copia de la app corriendo y la
// usa un agente a la vez (ver docs/reglas/varios-agentes.md).
//
// Reemplaza a preparar-worktree.sh: en el shell de esta máquina (PowerShell) no hay bash.
// Adaptar: la lista ARCHIVOS_ENV y los pasos de PREPARACION.
// Uso (Orca lo corre solo por orca.yaml; a mano, desde cualquier carpeta del worktree):
//   node scripts/preparar-worktree.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVOS_ENV = [".env", "backend/.env", "frontend/.env"];

// En este orden: shared tiene que estar compilado antes de que typecheck lo importe.
const PREPARACION = [
  ["pnpm install --no-frozen-lockfile", "Instalando dependencias"],
  ["pnpm --filter @plato/shared build", "Compilando @plato/shared"],
  ["pnpm --filter @plato/backend prisma:generate", "Generando el cliente de Prisma"],
];

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(RAIZ);

function normalizar(ruta) {
  let real = ruta;
  try {
    real = realpathSync(ruta);
  } catch {
    // si no se puede resolver, se compara tal cual
  }
  real = resolve(real);
  return process.platform === "win32" ? real.toLowerCase() : real;
}

function repoPrincipal() {
  const salida = execFileSync("git", ["worktree", "list", "--porcelain"], { encoding: "utf8" });
  const primera = salida.split(/\r?\n/).find((linea) => linea.startsWith("worktree "));
  if (!primera) throw new Error("git worktree list no devolvió ningún worktree.");
  return primera.slice("worktree ".length).trim();
}

// shell: true porque en Windows pnpm es pnpm.cmd.
function ejecutar(comando, descripcion) {
  console.log(`\n> ${descripcion}: ${comando}`);
  const resultado = spawnSync(comando, { stdio: "inherit", shell: true });
  if (resultado.status !== 0) {
    console.error(`\nFalló "${comando}": el worktree no está listo.`);
    process.exit(resultado.status ?? 1);
  }
}

const principal = repoPrincipal();
if (normalizar(principal) === normalizar(RAIZ)) {
  console.log("Este es el repo principal, no un worktree: nada que preparar.");
  process.exit(0);
}

for (const archivo of ARCHIVOS_ENV) {
  const origen = join(principal, archivo);
  const destino = join(RAIZ, archivo);
  if (existsSync(origen) && !existsSync(destino)) {
    mkdirSync(dirname(destino), { recursive: true });
    copyFileSync(origen, destino);
    console.log(`copiado  ${archivo}`);
  } else if (!existsSync(origen)) {
    console.log(`AVISO: no existe ${origen} (créalo desde su .env.example en el repo principal).`);
  }
}

if (existsSync(join(RAIZ, "pnpm-lock.yaml"))) {
  for (const [comando, descripcion] of PREPARACION) ejecutar(comando, descripcion);
}

console.log("\nListo. Typecheck y pruebas corren aquí; el navegador, solo desde un worktree a la vez.");