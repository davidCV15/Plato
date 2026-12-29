#!/usr/bin/env python3
"""Bloqueos del harness para los comandos de shell del agente.

Corre antes de cada comando de shell (plugin de OpenCode). Si el comando cae en un
bloqueo, sale con 2 y el motivo en stderr: el harness no lo ejecuta y le devuelve
el motivo al agente. Existe para poder trabajar con varios agentes, y sin pedir
permiso por cada comando, sin depender de que cada agente recuerde las reglas:

- push a una rama protegida (o desde ella), y cualquier merge de PR;
- push forzado a la rama base (Hd_dev);
- push de la rama base sin el cierre del cambio: si lo que se sube toca código,
  tiene que traer una nota NUEVA en docs/historia/F-0xx.md y una regla (cualquier
  archivo de docs/reglas/ o un AGENTS.md modificado) o la línea "Regla: ninguna" en
  la nota. Se compara contra origin/Hd_dev;
- escrituras a la base de producción: todo comando que la nombre tiene que ir con
  default_transaction_read_only=on y no puede volver a abrir la escritura;
- commits con Co-Authored-By de un asistente o un bot (la autoría es de la persona);
- commits que agregan archivos .env o una clave escrita: se revisa lo que cambió
  respecto a HEAD, porque el hook corre ANTES del comando y un `git add -A &&
  git commit` todavía no ha agregado nada.

Windows: la entrada se lee como bytes UTF-8 (con la codificación local, una Á o una Í
rompía el JSON y el hook dejaba pasar todo), la salida de error va en UTF-8 y las
barras invertidas de las rutas no se tratan como escape.

No lleva rutas personales: vale para cualquier máquina. Necesita python3 en el PATH
(sin él el harness no bloquea nada).
Pruebas: python3 -m unittest discover -s .opencode/hooks -p "test_*.py"
"""
import json
import os
import re
import shlex
import subprocess
import sys

# Adaptar estas constantes al repo.
RAMAS_PROTEGIDAS = {'integracion', 'produccion', 'main', 'master'}
RAMA_DE_TRABAJO = 'Hd_dev'
BASE_DE_PRODUCCION = re.compile(r'rds\.amazonaws\.com|produccion\.ejemplo\.internal', re.I)
ENV_PERMITIDOS = {'.env.example', 'env.example', 'backend/.env.example', 'frontend/.env.example'}

SOLO_LECTURA = re.compile(r'default_transaction_read_only\s*=\s*on', re.I)
REABRE_ESCRITURA = re.compile(
    r'read\s+write|default_transaction_read_only\s*(=|to)\s*(off|false|0)|transaction_read_only\s*(=|to)\s*(off|false|0)', re.I)
SEPARADORES = re.compile(r'&&|\|\||;|\||\n')
COAUTOR_BOT = re.compile(
    r'co-authored-by:[^\n]*(noreply@anthropic\.com|\[bot\]|github-actions|copilot|claude|codex|gemini|cursor|openai|assistant|agent|opencode)',
    re.I)
CLAVE = re.compile(
    r'AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|'
    r'(AWS_SECRET_ACCESS_KEY|SMTP_PASS(WORD)?|JWT_SECRET|API_KEY|DATABASE_URL)\s*[:=]\s*["\']?[A-Za-z0-9+/_.:@-]{12,}')
LECTURA_DEL_ENTORNO = re.compile(r'\$\{|process\.env|os\.environ|getenv')
SIN_REVISAR = ('.opencode/hooks/', 'docs/')

# Cierre del cambio (se exige al subir la rama base).
HISTORIA_NUEVA = re.compile(r'^docs/historia/F-\d+[a-z]?\.md$')
REGLA_NINGUNA = re.compile(r'^\W*regla\W+ninguna', re.I | re.M)
EXENTO_DE_CIERRE = ('docs/', '.opencode/')  # además de cualquier .md
# Subcomandos de git que cambian lo que luego se sube. Como el hook corre ANTES de todo el comando,
# si van delante de un push a la rama base en la misma línea no se puede saber qué se va a subir.
CAMBIA_LO_QUE_SE_SUBE = {'merge', 'commit', 'pull', 'rebase', 'cherry-pick', 'reset', 'revert', 'am', 'apply'}


def segmentos(comando):
    """Los comandos sueltos de una línea compuesta, ya partidos en palabras."""
    for crudo in SEPARADORES.split(comando):
        if os.name == 'nt':
            # En Windows la barra invertida separa rutas; shlex (modo POSIX) la tomaría por escape.
            crudo = crudo.replace('\\', '/')
        try:
            palabras = shlex.split(crudo, posix=True)
        except ValueError:
            palabras = crudo.split()
        # Asignaciones de entorno delante (PGOPTIONS=... psql) no cuentan como el programa.
        while palabras and re.match(r'^[A-Za-z_][A-Za-z0-9_]*=', palabras[0]):
            palabras = palabras[1:]
        if palabras:
            yield palabras


def subcomando_git(palabras):
    """('push', [argumentos], ruta de -C) si es un git, o None."""
    if not palabras or os.path.basename(palabras[0]) != 'git':
        return None
    i, ruta = 1, None
    while i < len(palabras) and palabras[i].startswith('-'):
        if palabras[i] in ('-C', '-c') and i + 1 < len(palabras):
            if palabras[i] == '-C':
                ruta = palabras[i + 1]
            i += 2
        else:
            i += 1
    if i >= len(palabras):
        return None
    return palabras[i], palabras[i + 1:], ruta


def git(ruta, *args):
    try:
        return subprocess.run(['git', '-C', ruta or '.', *args], capture_output=True, text=True,
                              encoding='utf-8', errors='replace', timeout=10).stdout
    except Exception:
        return ''


def rama_actual(ruta):
    return git(ruta, 'branch', '--show-current').strip()


def refspec(ref, ruta):
    """(origen, destino) de un refspec de push, sin + ni refs/heads/ y con HEAD resuelto a la rama actual."""
    origen, _, destino = ref.lstrip('+').partition(':')
    destino = destino or origen
    origen = re.sub(r'^refs/heads/', '', origen)
    destino = re.sub(r'^refs/heads/', '', destino)
    if destino == 'HEAD':
        destino = rama_actual(ruta)
    return origen, destino


def es_exento(archivo):
    return archivo.startswith(EXENTO_DE_CIERRE) or archivo.endswith('.md')


def cierre_incompleto(origen, ruta):
    """Qué le falta al cierre de lo que se va a subir a la rama base, o None si está completo."""
    base = f'origin/{RAMA_DE_TRABAJO}'
    if not origen or not git(ruta, 'rev-parse', '--verify', '--quiet', base).strip():
        return None  # sin origin/Hd_dev no hay contra qué comparar
    cambiados = git(ruta, 'diff', '--name-only', base, origen).split()
    if all(es_exento(f) for f in cambiados):
        return None  # solo documentación: no hay cierre que exigir
    nuevos = git(ruta, 'diff', '--name-only', '--diff-filter=A', base, origen).split()
    historia = [f for f in nuevos if HISTORIA_NUEVA.match(f)]
    faltan = []
    if not historia:
        faltan.append('una nota nueva en docs/historia/F-0xx.md')
    regla_tocada = any(f.startswith('docs/reglas/') or os.path.basename(f) == 'AGENTS.md' for f in cambiados)
    if not regla_tocada:
        declara_ninguna = any(REGLA_NINGUNA.search(git(ruta, 'show', f'{origen}:{f}')) for f in historia)
        if not declara_ninguna:
            faltan.append('una regla en docs/reglas/ o en el AGENTS.md del área '
                          '(o la línea "Regla: ninguna (motivo)" en la nota de historia)')
    return faltan or None


def motivo_push_a_base(args, origen, crudo, ruta):
    if crudo.startswith('+') or any(a in ('-f', '--force') or a.startswith('--force') for a in args):
        return (f'push forzado a {RAMA_DE_TRABAJO}: reescribe la historia que usan todos los worktrees. '
                f'Si hay conflicto, haz merge de origin/{RAMA_DE_TRABAJO} en tu rama.')
    faltan = cierre_incompleto(origen, ruta)
    if faltan:
        return (f'push a {RAMA_DE_TRABAJO} sin el cierre del cambio; falta: ' + '; '.join(faltan) +
                '. Ejecuta /cerrar-cambio en tu rama y vuelve a hacer el merge.')
    return None


def motivo_push(args, ruta, cambio_previo=False):
    protegidas = ' y '.join(sorted(RAMAS_PROTEGIDAS))
    if any(a in ('--all', '--mirror') for a in args):
        return f'git push --all/--mirror sube también {protegidas}.'
    refs = [a for a in args if not a.startswith('-')]
    refspecs = refs[1:]  # git push <remoto> <refspec...>
    if refspecs:
        destinos = [(*refspec(r, ruta), r) for r in refspecs]
    else:
        destinos = [('HEAD', rama_actual(ruta), '')]
    for _, destino, crudo in destinos:
        if destino in RAMAS_PROTEGIDAS:
            donde = f'a {crudo}' if crudo else f'desde la rama {destino}'
            return (f'git push {donde}: {protegidas} solo las mueve el líder del proyecto; '
                    f'tu trabajo entra por {RAMA_DE_TRABAJO}.')
    for origen, destino, crudo in destinos:
        if destino == RAMA_DE_TRABAJO:
            if cambio_previo:
                return (f'push a {RAMA_DE_TRABAJO} encadenado a un merge, commit o pull en el mismo comando: '
                        'el hook comprueba antes de que corra nada y no puede ver qué se va a subir. '
                        'Haz el merge en un comando y el push en otro.')
            m = motivo_push_a_base(args, origen, crudo, ruta)
            if m:
                return m
    return None


def motivo_merge_pr(palabras):
    if palabras[0] == 'gh' and len(palabras) >= 3 and palabras[1] == 'pr' and palabras[2] == 'merge':
        return 'gh pr merge: los PR los une el líder del proyecto.'
    if palabras[0] == 'gh' and len(palabras) >= 2 and palabras[1] == 'api' and any(re.search(r'/pulls/\d+/merge\b', p) for p in palabras):
        return 'Unir un PR por la API de GitHub: los PR los une el líder del proyecto.'
    return None


def mensaje_de_commit(comando, args, ruta):
    """El texto del mensaje: -m, --message, -F/--file y heredocs que haya en la línea."""
    partes = []
    i = 0
    while i < len(args):
        a = args[i]
        if a in ('-m', '--message') and i + 1 < len(args):
            partes.append(args[i + 1]); i += 2; continue
        if a.startswith('-m') and len(a) > 2:
            partes.append(a[2:]); i += 1; continue
        if a in ('-F', '--file') and i + 1 < len(args):
            archivo = args[i + 1]
            try:
                with open(archivo if os.path.isabs(archivo) else os.path.join(ruta or '.', archivo),
                          encoding='utf-8', errors='replace') as f:
                    partes.append(f.read())
            except OSError:
                pass
            i += 2; continue
        i += 1
    partes.append(comando)  # heredocs y mensajes que shlex no separó
    return '\n'.join(partes)


def claves_en_cambios(ruta):
    """Archivos .env o con una clave escrita entre lo que cambió respecto a HEAD (sin mostrar valores)."""
    raiz = git(ruta, 'rev-parse', '--show-toplevel').strip()
    if not raiz:
        return []
    cambiados = set(git(ruta, 'diff', 'HEAD', '--name-only').split())
    cambiados |= set(git(ruta, 'ls-files', '--others', '--exclude-standard').split())
    hallados = []
    for archivo in sorted(cambiados):
        nombre = os.path.basename(archivo)
        if (nombre == '.env' or nombre.startswith('.env.')) and archivo not in ENV_PERMITIDOS and not nombre.endswith('.example'):
            hallados.append(f'{archivo} (archivo .env)')
            continue
        if archivo.startswith(SIN_REVISAR) or nombre.endswith('.example'):
            continue
        completa = os.path.join(raiz, archivo)
        try:
            with open(completa, encoding='utf-8', errors='ignore') as f:
                texto = f.read(200_000)
        except OSError:
            continue
        for linea in texto.splitlines():
            if CLAVE.search(linea) and not LECTURA_DEL_ENTORNO.search(linea):
                hallados.append(f'{archivo} (parece una clave escrita)')
                break
    return hallados


def motivo_commit(comando, args, ruta, cwd):
    texto = mensaje_de_commit(comando, args, ruta or cwd)
    if COAUTOR_BOT.search(texto):
        return 'git commit con Co-Authored-By de un asistente o un bot: la autoría del commit es de la persona.'
    hallados = claves_en_cambios(ruta or cwd)
    if hallados:
        return 'git commit con claves o archivos .env entre los cambios: ' + ', '.join(hallados) + '. Van en un .env local o en el gestor de secretos.'
    return None


def motivo(comando, cwd='.'):
    if BASE_DE_PRODUCCION.search(comando):
        if not SOLO_LECTURA.search(comando):
            return 'Comando contra la base de producción sin PGOPTIONS default_transaction_read_only=on: producción es solo lectura.'
        if REABRE_ESCRITURA.search(comando):
            return 'El comando vuelve a abrir la escritura en la base de producción: producción es solo lectura.'
    cambio_previo = False
    for palabras in segmentos(comando):
        m = motivo_merge_pr(palabras)
        if m:
            return m
        g = subcomando_git(palabras)
        if g and g[0] == 'push':
            m = motivo_push(g[1], os.path.join(cwd, g[2]) if g[2] else cwd, cambio_previo)
            if m:
                return m
        if g and g[0] == 'commit':
            m = motivo_commit(comando, g[1], g[2], cwd)
            if m:
                return m
        if g and g[0] in CAMBIA_LO_QUE_SE_SUBE:
            cambio_previo = True
    return None


def main():
    try:
        # Bytes y UTF-8 explícito: con la codificación local de Windows, una Á o una Í rompía el JSON.
        entrada = json.loads(sys.stdin.buffer.read().decode('utf-8', errors='replace'))
    except Exception:
        return 0
    if not isinstance(entrada, dict):
        return 0
    if str(entrada.get('tool_name', '')).lower() not in ('bash', 'shell'):
        return 0
    comando = (entrada.get('tool_input') or {}).get('command') or ''
    m = motivo(comando, entrada.get('cwd') or '.')
    if m:
        try:
            sys.stderr.reconfigure(encoding='utf-8')
        except Exception:
            pass
        print(f'BLOQUEADO por .opencode/hooks/bloqueos.py: {m}', file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())