# AmbLeMa Web (`amblema-front`)

Portal público y área privada PECA de Fundación AmbLeMa.

- **Stack:** Angular 21.2 (`@angular/core@21.2.28`, CLI / `build-angular` / `@angular/ssr@21.2.34`), builder `application` (esbuild), TypeScript 5.9, RxJS 7.8, `zone.js@0.15`, Node `22.23.4-bookworm` (npm `10.9.9`), Nebular 17, NGXS 21, Quill 2 (`ngx-quill@30`), Chart.js 4 (`ng2-charts@10`), `angular2-smart-table@4.2`, `@ng-bootstrap/ng-bootstrap@20`, `@ng-select/ng-select@21`, `ngx-owl-carousel-o@21`, ESLint (`@angular-eslint@21.4`).
- **Historial de la actualización Angular 11 → 21:** ver `docs/superpowers/specs/2026-12-08-angular-21-upgrade-design.md`.

## Desarrollo y pruebas

- Levantar el servidor de desarrollo en contenedor Node 22 (`http://localhost:2007`):
  ```bash
  docker compose -f docker-compose.dev.yml up -d
  ```
- Pruebas unitarias (Node 22 `node:test`):
  ```bash
  docker exec amblema-front-dev-qa npm test
  ```
- Linter:
  ```bash
  docker exec amblema-front-dev-qa npm run lint
  ```
- Suite E2E Playwright (`readonly`, `mutating` y `smoke:prod` contra Nginx): ver [`e2e-playwright/README.md`](e2e-playwright/README.md).

## Despliegue a producción

El despliegue es **prerender estático puro**: en el servidor, `docker-compose.yml` levanta la imagen `devbinaural/nginx-angular:latest`, que monta el repositorio y sirve `dist/browser` según `vhost-template.conf`. En producción no corre Node.

### Desplegar

1. Verificar que `src/environments/environment.prod.ts` apunta a la API y claves de producción.
2. Ejecutar el build de producción con prerender (consulta `https://amblema.org/api/` vía `scripts/generate-sitemap.js`, actualiza `src/sitemap.xml` y `prerender-routes.txt` y genera `dist/browser` con `@angular/ssr` sin `dist/server`):
   ```bash
   docker exec amblema-front-dev-qa npm run prerender
   ```
3. Revisar los cambios generados y hacer commit de `dist/browser` (y retirar `dist/server` heredado si aún existe) solo con autorización explícita.
4. En el servidor, actualizar el repositorio (`git pull`); Nginx sirve el nuevo `dist/browser` sin reiniciar contenedores.

### Vuelta atrás (rollback)

Para volver exactamente al bundle anterior sin dejar ficheros nuevos sobrantes:

```bash
git rm -rf dist/browser
git checkout <commit-anterior> -- dist/browser
```

(O restaurar una copia íntegra de `dist/browser` previa en el servidor.)

### Seguridad y ficheros retirados

- No hay CI/CD de GitLab ni registry de imágenes en uso: `.gitlab-ci.yml`, `build.sh`, `deploy.sh`, `prod.Dockerfile` y `nginx-site.template.conf` fueron retirados.
- **Aviso:** los antiguos `build.sh` y `deploy.sh` contenían en claro un token del registry de GitLab y credenciales de Docker Hub (`devbinaural`) que permanecen en el historial de Git; deben rotarse si siguen vigentes.
