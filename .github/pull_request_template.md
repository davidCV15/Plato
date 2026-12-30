<!-- PR del líder del proyecto hacia integracion o produccion. Los agentes no abren PR: entregan por merge local a Hd_dev (ver AGENTS.md). -->

## Qué cambia

<!-- Para quien usa la app, no solo qué archivos tocaste. -->

## Cómo se probó

- [ ] Typecheck sin caché y build, en primer plano: `pnpm typecheck && pnpm build`

- [ ] La prueba nueva FALLA con el código anterior (di cuál):

- [ ] En el navegador, como lo haría la persona que lo usa. Pasos:

- [ ] Revisión crítica de otro agente (`/revisar`): veredicto y qué se corrigió

## Historia

- [ ] Nota `docs/historia/F-xxx.md` y su fila en `docs/historia/README.md`

- [ ] Si dejó una regla: una frase en `docs/reglas/<area>.md`, citando la nota

## Reglas críticas que aplican

- [ ] Nada falla en silencio; nada se borra sin vuelta atrás

- [ ] Lo que ya funciona en producción no se rediseña

- [ ] Sin claves ni archivos `.env`; commits sin `Co-Authored-By` de asistentes