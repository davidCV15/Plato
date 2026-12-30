"""Pruebas del hook en Windows y con acentos: lo que antes fallaba sin avisar.

Corren con: python3 -m unittest discover -s .opencode/hooks -p "test_*.py"
Las de rutas de Windows se saltan en otros sistemas.
"""
import json
import os
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import bloqueos  # noqa: E402
from test_bloqueos import confirmar, escribir, repo_con_origen  # noqa: E402

HOOK = os.path.join(os.path.dirname(__file__), 'bloqueos.py')


@unittest.skipUnless(os.name == 'nt', 'solo aplica a rutas de Windows')
class RutasDeWindows(unittest.TestCase):
    def test_la_barra_invertida_no_se_pierde(self):
        palabras = next(bloqueos.segmentos(r'git -C D:\Plato push origin Hd_dev'))
        self.assertEqual(palabras[2], 'D:/Plato')

    def test_el_cierre_se_exige_con_ruta_de_windows_con_y_sin_comillas(self):
        d = repo_con_origen()
        escribir(d, 'backend/src/a.ts', 'export const a = 1\n')
        confirmar(d)
        self.assertIn('docs/historia', bloqueos.motivo(f'git -C {d} push origin Hd_dev'))
        self.assertIn('docs/historia', bloqueos.motivo(f'git -C "{d}" push origin Hd_dev'))


class Utf8(unittest.TestCase):
    def test_un_comando_con_mayusculas_acentuadas_se_sigue_evaluando(self):
        comando = 'echo "Índice y Área"; git push origin produccion'
        entrada = json.dumps({'tool_name': 'bash', 'tool_input': {'command': comando}, 'cwd': '.'},
                             ensure_ascii=False).encode('utf-8')
        r = subprocess.run([sys.executable, HOOK], input=entrada, capture_output=True)
        self.assertEqual(r.returncode, 2)

    def test_el_motivo_sale_en_utf8(self):
        entrada = json.dumps({'tool_name': 'Bash', 'tool_input': {'command': 'git push origin produccion'}, 'cwd': '.'}).encode('utf-8')
        r = subprocess.run([sys.executable, HOOK], input=entrada, capture_output=True)
        self.assertIn('líder'.encode('utf-8'), r.stderr)


if __name__ == '__main__':
    unittest.main(verbosity=1)