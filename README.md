# AmbLeMa Web

Este proyecto fue generado con [Angular CLI](https://github.com/angular/angular-cli) versión 8.3.25 cuando se creó; hoy el proyecto está en Angular 11 (CLI 11.0.x, Node 14 en el contenedor de desarrollo) y la subida a Angular 21 está en curso (ver `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md`).

## Despliegue a producción

El despliegue es estático: en el servidor, `docker-compose.yml` levanta la imagen
`devbinaural/nginx-angular:latest`, que monta el repositorio y sirve `dist/browser` según
`vhost-template.conf`. En producción no corre Node: las rutas se prerenderizan al
construir y `dist/browser` y `dist/server` están versionados en el repositorio.

### Desplegar

1. Generar el build de producción con prerender (`npm run prerender` sobre el build de
   producción). Comprobar antes que `src/environments/environment.prod.ts` apunta a los
   valores correctos de producción.
2. Hacer commit del `dist/browser` resultante, solo con el visto bueno de Fidel.
3. En el servidor, actualizar el repositorio; nginx sirve el nuevo `dist/browser` sin
   reiniciar nada más.

### Vuelta atrás

Volver al commit anterior de `dist/browser` (o restaurar una copia de la carpeta en el
servidor).

No hay CI/CD ni registry de imágenes: `prod.Dockerfile` y `nginx-site.template.conf` no se
usan en el despliegue real y se eliminarán en una fase posterior.
