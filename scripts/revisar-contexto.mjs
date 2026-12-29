#!/usr/bin/env node
// Avisa cuando los archivos de instrucciones de OpenCode (AGENTS.md) crecen más de lo recomendado.
// Reemplaza a revisar-contexto.sh: Node ya es requisito del repo y funciona en PowerShell, cmd y bash.
// Recomendación oficial: menos de 200 líneas por archivo; el aviso de OpenCode salta a 150k caracteres.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_CHARS = Number(process.env.MAX_CHARS ?? 20000);
const MAX_LINEAS = Number(process.env.MAX_LINEAS ?? 200);
const IGNORAR = new Set(["node_modules", ".next", "dist", ".git"]);

function buscarAgentsMd(dir, hallados = []) {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    if (entrada.isDirectory()) {
      if (!IGNORAR.has(entrada.name)) buscarAgentsMd(join(dir, entrada.name), hallados);
    } else if (entrada.name === "AGENTS.md") {
      hallados.push(join(dir, entrada.name));
    }
  }
  return hallados;
}

let avisos = 0;
let tamanoRaiz = 0;

for (const archivo of buscarAgentsMd(RAIZ).sort()) {
  const texto = readFileSync(archivo, "utf8");
  const chars = Buffer.byteLength(texto, "utf8");
  const lineas = texto.split("\n").length - (texto.endsWith("\n") ? 1 : 0);
  const ruta = relative(RAIZ, archivo).split(sep).join("/");
  if (ruta === "AGENTS.md") tamanoRaiz = chars;
  if (chars > MAX_CHARS || lineas > MAX_LINEAS) {
    console.log(
      `AVISO: ${ruta} tiene ${chars} caracteres / ${lineas} líneas (tope ${MAX_CHARS} / ${MAX_LINEAS}). ` +
        "Mover narrativa a docs/historia/ y reglas a <area>/AGENTS.md o docs/reglas/<tema>.md.",
    );
    avisos++;
  }
}

if (avisos === 0) {
  console.log(`AGENTS.md y reglas dentro de los topes (${tamanoRaiz} caracteres en AGENTS.md).`);
}
// Verificado de punta a punta en F-016.