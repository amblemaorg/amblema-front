# Registro de cambios visuales de la subida a Angular 21 (amblema-front)

Acumula, a lo largo de los planes 1 a 6, cada diferencia visible que aparece al actualizar
(captura que cambia, componente que se ve distinto, comportamiento de navegador que se
pierde). Cada plan lo presenta a Fidel en su punto de control. Una captura de la suite
`readonly` o `mutating` solo se regenera después de anotar aquí la entrada y con la decisión
tomada.

## Plantilla de entrada

```
### AAAA-MM-DD — <título corto>

- **Fecha:** AAAA-MM-DD
- **Fase:** <fase del diseño: 0, 1, 2, ...>
- **Pantalla:** <ruta o componente>
- **Captura antes / después:** `<ruta o nombre de la referencia>` (antes) → `<ruta o adjunto>` (después)
- **Causa:** <qué cambio de dependencia o de configuración lo provoca>
- **Decisión:** <aceptado por Fidel el AAAA-MM-DD / revertido / pendiente> y por qué
```

## Entradas

### 2026-12-08 — Pérdida del build ES5 y de los navegadores antiguos

- **Fecha:** 2026-12-08
- **Fase:** 0 (decisión de alcance del diseño; se hará efectiva en la subida a Angular 12-15)
- **Pantalla:** toda la web pública y el área PECA
- **Captura antes / después:** no aplica (no cambia ninguna captura de Chromium; deja de servirse
  el bundle `main-es5.*.js` a los navegadores que no soportan ES2015)
- **Causa:** Angular 11 genera dos bundles (ES5 y ES2015) y el navegador elige uno; las versiones
  siguientes retiran el ES5 y los navegadores sin soporte de ES2017+ (Internet Explorer 11,
  Safari y Chrome antiguos) dejan de estar soportados.
- **Decisión:** aceptado por Fidel el 2026-12-08.
