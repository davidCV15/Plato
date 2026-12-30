"""Pruebas de los bloqueos: cada bloqueo bloquea y lo de todos los días pasa.

Corren con: python3 -m unittest discover -s .opencode/hooks -p "test_*.py"
Además de llamar a `motivo`, cada grupo pasa al menos un caso por el programa entero
(stdin y código de salida 2), que es como lo llama el harness.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import bloqueos  # noqa: E402

HOOK = os.path.join(os.path.dirname(__file__), 'bloqueos.py')
RDS = 'app.abc123.us-east-1.rds.amazonaws.com'


def ejecutar_hook(entrada):
    """Corre el hook como lo hace el harness: JSON por stdin; la salida se lee como UTF-8."""
    return subprocess.run([sys.executable, HOOK], input=entrada, capture_output=True,
                          text=True, encoding='utf-8', timeout=60)


def correr(comando, cwd='.'):
    return ejecutar_hook(json.dumps({'tool_name': 'Bash', 'tool_input': {'command': comando}, 'cwd': cwd}))


def repo_en(rama):
    d = tempfile.mkdtemp()
    subprocess.run(['git', 'init', '-q', '-b', rama, d], check=True)
    subprocess.run(['git', '-C', d, '-c', 'user.name=t', '-c', 'user.email=t@local.test',
                    'commit', '-q', '--allow-empty', '-m', 'inicio'], check=True)
    return d


def repo_con_origen():
    """Un clon con Hd_dev ya subida a su 'origin' (un repo bare local)."""
    remoto = tempfile.mkdtemp()
    subprocess.run(['git', 'init', '-q', '--bare', '-b', 'Hd_dev', remoto], check=True)
    d = repo_en('Hd_dev')
    subprocess.run(['git', '-C', d, 'remote', 'add', 'origin', remoto], check=True)
    subprocess.run(['git', '-C', d, 'push', '-q', 'origin', 'Hd_dev'], check=True)
    return d


def escribir(d, ruta, texto):
    completa = os.path.join(d, ruta)
    os.makedirs(os.path.dirname(completa), exist_ok=True)
    with open(completa, 'w', encoding='utf-8', newline='\n') as f:
        f.write(texto)


def confirmar(d, mensaje='cambio'):
    subprocess.run(['git', '-C', d, 'add', '-A'], check=True)
    subprocess.run(['git', '-C', d, '-c', 'user.name=t', '-c', 'user.email=t@local.test',
                    'commit', '-q', '-m', mensaje], check=True)


class Push(unittest.TestCase):
    def test_push_a_rama_protegida_se_bloquea(self):
        for c in ['git push origin integracion', 'git push origin produccion', 'git push origin main', 'git push origin master',
                  'git push origin HEAD:integracion', 'git push origin desarrollo:produccion',
                  'git push -u origin refs/heads/produccion', 'git push --force origin +integracion',
                  'git push --all origin', 'git -C backend push origin integracion',
                  'cd x && git push origin integracion']:
            self.assertIsNotNone(bloqueos.motivo(c), c)

    def test_push_sin_rama_desde_protegida_se_bloquea(self):
        for rama in ['integracion', 'produccion', 'main', 'master']:
            d = repo_en(rama)
            self.assertIsNotNone(bloqueos.motivo('git push', cwd=d))
            self.assertIsNotNone(bloqueos.motivo('git push origin', cwd=d))
            self.assertIsNotNone(bloqueos.motivo('git push origin HEAD', cwd=d))
        self.assertIsNone(bloqueos.motivo('git push', cwd=repo_en('Hd_dev')))

    def test_push_a_Hd_dev_y_ramas_de_agente_pasa(self):
        d = repo_en('Hd_dev')  # sin origin: no hay contra qué comparar el cierre
        for c in ['git push origin Hd_dev', 'git push -q origin Hd_dev',
                  'git push origin agente/arreglo-firma', 'git push -u origin HEAD:agente/produccion-ui',
                  'git push origin feature/Hd_dev/nueva-funcionalidad']:
            self.assertIsNone(bloqueos.motivo(c, cwd=d), c)

    def test_el_programa_sale_con_2(self):
        r = correr('git push origin produccion')
        self.assertEqual(r.returncode, 2)
        self.assertIn('líder del proyecto', r.stderr)
        self.assertEqual(correr('git push origin desarrollo').returncode, 0)


class RamaBase(unittest.TestCase):
    def test_codigo_sin_nota_de_historia_se_bloquea(self):
        d = repo_con_origen()
        escribir(d, 'backend/src/a.ts', 'export const a = 1\n')
        confirmar(d)
        self.assertIn('docs/historia', bloqueos.motivo('git push origin Hd_dev', cwd=d))
        r = correr('git push origin Hd_dev', cwd=d)
        self.assertEqual(r.returncode, 2)
        self.assertIn('/cerrar-cambio', r.stderr)

    def test_historia_sin_regla_se_bloquea_salvo_regla_ninguna(self):
        d = repo_con_origen()
        escribir(d, 'backend/src/a.ts', 'export const a = 1\n')
        escribir(d, 'docs/historia/F-020.md', '# F-020\nQué pasó.\n')
        confirmar(d)
        self.assertIn('regla', bloqueos.motivo('git push origin Hd_dev', cwd=d))
        escribir(d, 'docs/historia/F-021.md', '# F-021\n- **Regla:** ninguna (ajuste cosmético)\n')
        confirmar(d)
        self.assertIsNone(bloqueos.motivo('git push origin Hd_dev', cwd=d))

    def test_historia_y_regla_del_area_pasan(self):
        d = repo_con_origen()
        escribir(d, 'frontend/src/a.tsx', 'export const a = 1\n')
        escribir(d, 'docs/historia/F-020.md', '# F-020\n')
        escribir(d, 'frontend/AGENTS.md', '- Regla nueva. > Justificación: [F-020]\n')
        confirmar(d)
        self.assertIsNone(bloqueos.motivo('git push origin Hd_dev', cwd=d))
        self.assertIsNone(bloqueos.motivo('git -C . push origin Hd_dev', cwd=d))

    def test_cambios_solo_de_documentacion_pasan(self):
        d = repo_con_origen()
        escribir(d, 'docs/arquitectura.md', 'texto\n')
        confirmar(d)
        self.assertIsNone(bloqueos.motivo('git push origin Hd_dev', cwd=d))

    def test_push_forzado_a_la_rama_base_se_bloquea(self):
        d = repo_con_origen()
        for c in ['git push --force origin Hd_dev', 'git push -f origin Hd_dev',
                  'git push --force-with-lease origin Hd_dev', 'git push origin +Hd_dev']:
            self.assertIn('forzado', bloqueos.motivo(c, cwd=d), c)

    def test_push_de_una_rama_de_agente_no_exige_cierre(self):
        d = repo_con_origen()
        escribir(d, 'backend/src/a.ts', 'export const a = 1\n')
        confirmar(d)
        self.assertIsNone(bloqueos.motivo('git push origin agente/arreglo', cwd=d))

    def test_nota_con_mayusculas_acentuadas_y_regla_ninguna_pasa(self):
        # Una Í o una Á (bytes 0x8D y 0x81) rompían la lectura de `git show` con la codificación local de Windows.
        d = repo_con_origen()
        escribir(d, 'backend/src/a.ts', 'export const a = 1\n')
        escribir(d, 'docs/historia/F-030.md', '# F-030\nÍndice y Área.\nRegla: ninguna (ajuste cosmético)\n')
        confirmar(d)
        self.assertIsNone(bloqueos.motivo('git push origin Hd_dev', cwd=d))
    
    def test_push_a_la_rama_base_encadenado_a_un_merge_se_bloquea(self):
        # El hook corre antes que todo el comando: tras un merge en la misma línea no puede ver qué se sube.
        d = repo_con_origen()
        for c in ['git merge agente/x; git push origin Hd_dev',
                  'git commit -m "x"; git push origin Hd_dev',
                  'git pull --ff-only origin Hd_dev; git merge --no-ff agente/x; git push origin Hd_dev']:
            self.assertIn('encadenado', bloqueos.motivo(c, cwd=d), c)
        self.assertIsNone(bloqueos.motivo('git fetch origin; git push origin Hd_dev', cwd=d))
        self.assertIsNone(bloqueos.motivo('git commit -m "x"; git push origin agente/x', cwd=d))


class MergeDePR(unittest.TestCase):
    def test_merge_de_pr_se_bloquea(self):
        for c in ['gh pr merge 123 --squash', 'gh pr merge --admin', 'gh api -X PUT repos/org/repo/pulls/12/merge']:
            self.assertIsNotNone(bloqueos.motivo(c), c)
        self.assertEqual(correr('gh pr merge 5').returncode, 2)

    def test_ver_y_crear_pr_pasa(self):
        for c in ['gh pr view 12', 'gh pr create --base Hd_dev --title x --body y', 'gh pr list']:
            self.assertIsNone(bloqueos.motivo(c), c)


class Produccion(unittest.TestCase):
    def test_psql_a_produccion_sin_solo_lectura_se_bloquea(self):
        for c in [f'psql -h {RDS} -U app -d app -c "delete from items"',
                  f'PGOPTIONS="-c statement_timeout=30000" psql -h {RDS} -d app',
                  f'DATABASE_URL=postgresql://u@{RDS}/app npx prisma migrate deploy']:
            self.assertIsNotNone(bloqueos.motivo(c), c)
        self.assertEqual(correr(f'psql -h {RDS} -d app -c "update items set nombre=1"').returncode, 2)

    def test_reabrir_la_escritura_se_bloquea(self):
        base = f"export PGOPTIONS='-c default_transaction_read_only=on'; psql -h {RDS} -d app -c "
        for sql in ['"begin read write; delete from items; commit"',
                    '"set default_transaction_read_only = off; delete from items"',
                    '"set session characteristics as transaction read write"']:
            self.assertIsNotNone(bloqueos.motivo(base + sql), sql)

    def test_lectura_en_solo_lectura_y_la_base_local_pasan(self):
        self.assertIsNone(bloqueos.motivo(f"PGOPTIONS='-c default_transaction_read_only=on' psql -h {RDS} -d app -c 'select 1'"))
        self.assertIsNone(bloqueos.motivo('psql -h localhost -U app -d app -c "delete from items"'))
        self.assertIsNone(bloqueos.motivo('docker compose exec postgres psql -U app app -c "truncate items"'))


class Commits(unittest.TestCase):
    def test_coautor_bot_se_bloquea(self):
        d = repo_en('Hd_dev')
        for c in ['git commit -m "fix: x" -m "Co-Authored-By: Claude <noreply@anthropic.com>"',
                  'git commit -m "feat: y\n\nCo-authored-by: github-actions[bot] <x@users.noreply.github.com>"',
                  'git commit -F msg.txt']:
            escribir(d, 'msg.txt', 'docs: z\n\nCo-Authored-By: Copilot <copilot@github.com>\n')
            self.assertIsNotNone(bloqueos.motivo(c, cwd=d), c)
        self.assertEqual(correr('git commit -m "Co-Authored-By: Codex <bot@example.com>"', cwd=d).returncode, 2)

    def test_coautor_persona_y_commit_normal_pasan(self):
        d = repo_en('Hd_dev')
        escribir(d, 'src/a.ts', 'export const url = process.env.DATABASE_URL\n')
        for c in ['git commit -m "fix(formularios): guardar al salir"',
                  'git commit -m "feat: x" -m "Co-Authored-By: Ana Pérez <ana@empresa.com>"',
                  'git commit -m "docs: regla nueva en docs/reglas/permisos.md"']:
            self.assertIsNone(bloqueos.motivo(c, cwd=d), c)

    def test_archivo_env_y_clave_escrita_se_bloquean(self):
        d = repo_en('Hd_dev')
        escribir(d, 'backend/.env', 'DB=1\n')
        self.assertIn('archivo .env', bloqueos.motivo('git add -A && git commit -m "x"', cwd=d))
        d = repo_en('Hd_dev')
        escribir(d, 'src/config.ts', 'const key = "AKIAABCDEFGHIJKLMNOP"\n')
        self.assertIn('clave', bloqueos.motivo('git commit -am "x"', cwd=d))
        self.assertEqual(correr('git commit -m "x"', cwd=d).returncode, 2)

    def test_env_example_y_lectura_del_entorno_pasan(self):
        d = repo_en('Hd_dev')
        escribir(d, '.env.example', 'JWT_SECRET=cambia-esto-por-una-clave-larga\n')
        escribir(d, 'backend/.env.example', 'DATABASE_URL=postgresql://localhost/app\n')
        escribir(d, 'src/db.ts', 'const DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost/app"\n')
        self.assertIsNone(bloqueos.motivo('git commit -am "x"', cwd=d))

    def test_mensaje_de_archivo_con_acentos_se_lee(self):
        # Un mensaje con Í leído con la codificación local lanzaba una excepción sin capturar.
        d = repo_en('Hd_dev')
        escribir(d, 'msg.txt', 'docs: Índice\n\nCo-Authored-By: Copilot <copilot@github.com>\n')
        self.assertIsNotNone(bloqueos.motivo('git commit -F msg.txt', cwd=d))


class Entrada(unittest.TestCase):
    def test_otras_herramientas_y_entrada_rota_pasan(self):
        self.assertEqual(ejecutar_hook('no es json').returncode, 0)
        self.assertEqual(ejecutar_hook(json.dumps({'tool_name': 'Read', 'tool_input': {}})).returncode, 0)

    def test_el_nombre_de_la_herramienta_no_distingue_mayusculas(self):
        for nombre in ['bash', 'Bash', 'shell']:
            entrada = json.dumps({'tool_name': nombre, 'tool_input': {'command': 'git push origin produccion'}, 'cwd': '.'})
            self.assertEqual(ejecutar_hook(entrada).returncode, 2, nombre)


if __name__ == '__main__':
    unittest.main(verbosity=1)