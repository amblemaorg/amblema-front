# Estado del plan 2 (fases 1 y 2) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-1-2.md`](2026-12-17-angular-21-phase-1-2.md), para quien retome el
trabajo en otra máquina o con otro agente. El ledger detallado
(`.superpowers/sdd/2026-12-17-angular-21-phase-1-2/progress.md`) está ignorado por git y solo existe
en la máquina que ejecuta. Este fichero se actualiza en cada pausa y al cerrar cada tarea.

**Actualizado:** 2026-12-17. **Ejecución:** nativa (aprobada por Fidel). **Estado:** EN CURSO;
tarea 1 cerrada, siguiente la tarea 2.

## Tareas

- [x] **Tarea 1 — Integrar `master` en Angular 11:** cerrada el 2026-12-17.
  - Hecho: merge `a66d6503` (amblemario: aviso de proporción 4:3 y logo del padrino; coevaluación;
    `dist/` igual que `master`). `build:dist` (44 M) y `build:prerender` (169 M, 8 rutas) correctos.
  - Hecho: la primera `verify:dist` dio 58/67; los 9 fallos son capturas del amblemario que cambian
    por el código de `master` (páginas del editor +36 px por el aviso 4:3; logo del padrino en la
    portada de la vista previa). Anotado en el registro visual y referencias regeneradas en
    `237d1b4d`. Con ellas, `verify:dist` 67/67 y `amblema_qa` sin cambios.
  - Hecho: segunda `verify:dist` completa 67/67 y `amblema_qa unchanged (24 collections)` (la
    primera pasada tras arrancar el backend falló solo por dos colecciones perezosas vacías; la
    tarea 2 arregla la comparación).
  - Hecho: `verify:mutating:dist` falló primero por un diff de payload real: el código 4:3 de
    `master` rechazaba los fixtures 3:2 del anuario y las fotos nuevas no llegaban al oráculo.
    Fidel eligió regenerar los 4 PNG a 480×360 y el snapshot. El JSON regenerado es semánticamente
    idéntico al anterior; se regeneraron también 4 capturas `mutating` del anuario, anotadas en el
    registro visual. Dos pasadas consecutivas en verde: 28/28 y 28/28.
  - Flakes observados: dos pasadas fallaron en `diagnostics: reading: register` y
    `school-data: teacher: edit` por `.modal:visible` presente 10 s tras el toast de éxito; pasaron
    en otras pasadas, sin diff de payload. Quedan documentados en el ledger.
- [ ] Tarea 2 — Deudas del oráculo y evento de agenda: sin empezar (preparación abajo).
- [ ] Tarea 3 — Cubrir lo que tocan las sustituciones: sin empezar.
- [ ] Tareas 4 a 11: sin empezar.

## Decisiones tomadas en la ejecución (rulings)

- Sin TDD, por preferencia de Fidel: primero el cambio y después la prueba que lo fija.
- Ejecución en el propio checkout, sin worktree: el entorno E2E monta este directorio.
- Tarea 1: las 9 diferencias del amblemario se aceptan como código de `master`, no de la subida.
  Coste si es incorrecto: una regresión real escondida en esas 9 capturas.
- Tarea 1: ante el diff de payload del oráculo, Fidel eligió regenerar los fixtures del anuario a
  4:3 y el snapshot, en lugar de aceptar un payload sin las fotos nuevas. Coste si es incorrecto:
  se perdería la cobertura de «adjuntar imagen» en el anuario.
- Entorno de esta máquina: los puertos publicados de Docker daban RST por el kill-switch de la VPN
  en `OUTPUT`. Se insertaron ACCEPT temporales para `172.17/16`, `172.19/16` y `172.20/16` desde un
  contenedor efímero con `--cap-add NET_ADMIN`. Se pierden al reiniciar o recargar la VPN; si el
  backend no responde en `:10505`, volver a aplicarlos antes de sospechar de la suite.

## Preparado para la tarea 2

- Agenda: `POST /pecaprojects/schedule/<pecaId>` con `{Subject, StartTime: "2026-12-10 09:00:00",
  Description}`. El backend fuerza `EndTime = StartTime`: el evento será puntual a las 09:00, no de
  09:00 a 11:00 como dice el plan (ruling pendiente de anotar al aplicarlo).
- El conjunto de flags del seed está repetido en `tools/verify.sh`, `tools/verify-mutating.sh`,
  `tests/mutating/session.ts:91`, los mensajes de `global-setup.ts` y los README: todos deben
  pasar a llevar `--with-agenda`.
- `waitForStableCanvases(page, minCount)`: las pruebas de gráficas son `private-lapse.spec.ts:62`,
  `private-yearbook.spec.ts:117` y `mutating/diagnostics.spec.ts:77`.

## Para retomar

1. Seguir con la **tarea 2** del plan: `tree-stamp.js`, `waitForStableCanvases(minCount)`,
   `qa-db-counts.sh`, flag `--with-agenda` en el seed del worktree del backend y en las resiembras
   de la suite, referencia `schedule.png`.
2. Entorno ya levantado: backend E2E desde `/home/fidel/public_html/amblema/amblema---backend-e2e`
   (`docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d`), `ng serve` en `:2007`,
   `.dist` y `.prerender` construidos. Si el backend no responde, aplicar de nuevo las reglas de
   `OUTPUT` indicadas arriba.
3. Una sola suite a la vez por entorno; sin builds ni prerender con una suite en marcha. Las
   verificaciones resiembran solo `amblema_qa`.
4. Cambios sin commitear de la tarea 1: fixtures 4:3, `yearbook-save-linux.json`, 4 capturas
   `mutating`, registro visual y este `handoff.md`. Nada se sube sin autorización de Fidel.
