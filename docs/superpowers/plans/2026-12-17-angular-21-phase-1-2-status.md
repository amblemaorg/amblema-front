# Estado del plan 2 (fases 1 y 2) — amblema-front

Copia versionada del estado de ejecución del plan
[`2026-12-17-angular-21-phase-1-2.md`](2026-12-17-angular-21-phase-1-2.md), para quien retome el
trabajo en otra máquina o con otro agente. El ledger detallado
(`.superpowers/sdd/2026-12-17-angular-21-phase-1-2/progress.md`) está ignorado por git y solo existe
en la máquina que ejecuta. Este fichero se actualiza en cada pausa y al cerrar cada tarea.

**Actualizado:** 2026-12-17. **Ejecución:** nativa (aprobada por Fidel). **Estado:** PAUSADO por
Fidel dentro de la tarea 1.

## Tareas

- [ ] **Tarea 1 — Integrar `master` en Angular 11:** en curso.
  - Hecho: merge `a66d6503` (amblemario: aviso de proporción 4:3 y logo del padrino; coevaluación;
    `dist/` igual que `master`). `build:dist` y `build:prerender` correctos.
  - Hecho: la primera `verify:dist` dio 58/67; los 9 fallos son capturas del amblemario que cambian
    por el código de `master` (páginas del editor +36 px por el aviso 4:3; logo del padrino en la
    portada de la vista previa). Anotado en el registro visual y referencias regeneradas en
    `237d1b4d`. Con ellas, `verify:dist` 67/67 y `amblema_qa` sin cambios.
  - Pendiente: segunda `verify:dist` completa (la pausa la cortó en 50/67, todas en verde) y
    `verify:mutating:dist`.
- [ ] Tarea 2 — Deudas del oráculo y evento de agenda: sin empezar (preparación abajo).
- [ ] Tarea 3 — Cubrir lo que tocan las sustituciones: sin empezar.
- [ ] Tareas 4 a 11: sin empezar.

## Decisiones tomadas en la ejecución (rulings)

- Sin TDD, por preferencia de Fidel: primero el cambio y después la prueba que lo fija.
- Ejecución en el propio checkout, sin worktree: el entorno E2E monta este directorio.
- Tarea 1: las 9 diferencias del amblemario se aceptan como código de `master`, no de la subida.
  Coste si es incorrecto: una regresión real escondida en esas 9 capturas.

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

1. Entorno levantado según [`e2e-playwright/SETUP.md`](../../../e2e-playwright/SETUP.md). La primera
   `verify:dist` tras arrancar el backend puede fallar solo por colecciones vacías nuevas: repetirla.
2. En `e2e-playwright/`: `npm run verify:dist` y `npm run verify:mutating:dist`. Si las dos pasan, la
   tarea 1 está cerrada; seguir con la tarea 2 del plan.
3. Una sola suite a la vez por entorno; sin builds con una suite en marcha.
