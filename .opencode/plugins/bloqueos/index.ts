import { Plugin } from "@opencode/plugin";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Adaptador del hook de bloqueos de Python (.opencode/hooks/bloqueos.py) para OpenCode V2.
 *
 * Antes de cada comando de shell le pasa el comando al hook por stdin. Si el hook sale con
 * código 2, el comando se REEMPLAZA por uno inofensivo que imprime el motivo y sale con 2;
 * así no se depende de qué hace OpenCode cuando un hook lanza una excepción.
 *
 * Falla cerrado sin lanzar errores en setup: si no hay Python, o si la autoprueba del hook
 * no responde como se espera, todos los comandos se reemplazan por un aviso claro.
 *
 * Requiere `node` en el PATH del shell del agente (el repo ya lo exige) para el aviso.
 */

const SONDA = "git push origin produccion"; // el hook debe bloquearla siempre, en cualquier repo

const RUTAS_PYTHON_WINDOWS = [
  join(homedir(), "AppData", "Local", "Programs", "Python", "Python312", "python.exe"),
  join(homedir(), "AppData", "Local", "Programs", "Python", "Python311", "python.exe"),
  join(homedir(), "AppData", "Local", "Programs", "Python", "Python310", "python.exe"),
  "C:\\Program Files\\Python312\\python.exe",
  "C:\\Program Files\\Python311\\python.exe",
  "C:\\Program Files\\Python310\\python.exe",
  "C:\\Python312\\python.exe",
  "C:\\Python311\\python.exe",
  "C:\\Python310\\python.exe",
];

const MENSAJE_SIN_PYTHON =
  "BLOQUEADO (harness de bloqueos): no se encontro Python 3 en el PATH ni en las rutas habituales " +
  "de Windows, asi que no se puede comprobar ningun comando. Instala Python 3.10+ y reinicia OpenCode.";

type Resultado = { estado: "permitido" | "bloqueado" | "error"; detalle: string };

export default Plugin.define({
  id: "bloqueos",
  async setup(ctx) {
    const proyecto = ctx.location.directory;
    const script = rutaDelHook(proyecto);
    const python = encontrarPython();

    // Autoprueba: si el hook no bloquea la sonda, algo esta roto y es mejor saberlo ya.
    let averia: string | undefined;
    if (!python) {
      averia = MENSAJE_SIN_PYTHON;
    } else {
      const prueba = evaluar(python, script, SONDA);
      if (prueba.estado !== "bloqueado") {
        averia =
          "BLOQUEADO (harness de bloqueos): la autoprueba del hook fallo, asi que no se puede garantizar " +
          `que bloquee. Detalle: ${prueba.detalle || "el hook dejo pasar la sonda"}. ` +
          'Revisa con: python3 -m unittest discover -s .opencode/hooks -p "test_*.py"';
      }
    }

    // Devuelve el motivo si hay que bloquear el comando, o undefined si puede correr.
    const revisar = (comando: string, cwd: string): string | undefined => {
      if (averia !== undefined) return averia;
      if (!python) return MENSAJE_SIN_PYTHON;
      const r = evaluar(python, script, comando, cwd);
      if (r.estado === "permitido") return undefined;
      return r.detalle; // bloqueado o error: en ambos casos no se ejecuta (falla cerrado)
    };

    // Shell real: command y cwd de verdad.
    await ctx.shell.hook("create.before", (event) => {
      const motivo = revisar(event.command, event.cwd);
      if (motivo !== undefined) event.command = comandoDeBloqueo(motivo);
    });

    // Red para herramientas con campo "command" (por si algun comando no pasa por el hook de shell).
    await ctx.tool.hook("execute.before", (event) => {
      const entrada = event.input as { command?: unknown; cwd?: unknown; workdir?: unknown } | undefined;
      if (typeof entrada?.command !== "string") return;
      const cwd =
        typeof entrada.cwd === "string" ? entrada.cwd : typeof entrada.workdir === "string" ? entrada.workdir : proyecto;
      const motivo = revisar(entrada.command, cwd);
      if (motivo !== undefined) {
        (event as { input: unknown }).input = { ...entrada, command: comandoDeBloqueo(motivo) };
      }
    });
  },
});

/** Ruta absoluta al hook, junto a este plugin: no depende del directorio donde corra el comando. */
function rutaDelHook(proyecto: string): string {
  try {
    return fileURLToPath(new URL("../../hooks/bloqueos.py", import.meta.url));
  } catch {
    return join(proyecto, ".opencode", "hooks", "bloqueos.py");
  }
}

function encontrarPython(): string | undefined {
  // Primero por nombre (PATH); en Windows, despues las rutas de instalacion habituales.
  // Los alias de la Microsoft Store fallan o expiran en 3 s y se pasa al siguiente.
  for (const candidato of ["python3", "python", "py", ...RUTAS_PYTHON_WINDOWS]) {
    try {
      execFileSync(candidato, ["--version"], { stdio: "ignore", timeout: 3000, windowsHide: true });
      return candidato;
    } catch {
      // siguiente
    }
  }
  return undefined;
}

/** Corre el hook con el contrato de siempre: JSON por stdin, codigo 2 = bloqueo, motivo en stderr. */
function evaluar(python: string, script: string, comando: string, cwd = "."): Resultado {
  const entrada = JSON.stringify({ tool_name: "Bash", tool_input: { command: comando }, cwd });
  try {
    execFileSync(python, [script], {
      input: Buffer.from(entrada, "utf8"),
      encoding: "utf8",
      timeout: 10_000,
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });
    return { estado: "permitido", detalle: "" };
  } catch (err: any) {
    const stderr = err?.stderr ? String(err.stderr).trim() : "";
    // Python tambien sale con 2 si no encuentra el script: solo cuenta como bloqueo si el hook lo firma.
    if (err?.status === 2 && stderr.includes("BLOQUEADO")) {
      return { estado: "bloqueado", detalle: stderr };
    }
    const codigo = err?.status ?? err?.code ?? "sin codigo";
    return {
      estado: "error",
      detalle: `BLOQUEADO (el hook de bloqueos fallo, codigo ${codigo}): ${stderr || err?.message || "sin detalle"}`,
    };
  }
}

/**
 * Comando inofensivo que imprime el motivo y sale con 2. El motivo va en base64 para que
 * no importe el shell (PowerShell, bash, cmd): ningun caracter especial queda sin escapar.
 */
function comandoDeBloqueo(motivo: string): string {
  const b64 = Buffer.from(motivo, "utf8").toString("base64");
  return `node -e "console.log(Buffer.from('${b64}','base64').toString('utf8')); process.exit(2)"`;
}