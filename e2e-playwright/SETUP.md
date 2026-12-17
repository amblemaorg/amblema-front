# Montar la verificación de la subida a Angular 21 en otra máquina

Hoy el entorno de verificación existe solo en la máquina de Fidel. Esta guía permite
reproducirlo desde cero en otra máquina Linux, o en esta tras perder los contenedores, para
que otra persona o un agente de IA en local ejecute `verify:dist` y `verify:mutating` con
los mismos resultados. Para el día a día (comandos, protecciones, qué cubre la suite) se usa
`README.md`; esta guía cubre solo la puesta en marcha.

## Qué no está en git y hay que crear a mano

- `amblema---db/.env` y `amblema---backend/.env` (credenciales locales; plantillas abajo).
- `e2e-playwright/node_modules`, `.dist/`, `.prerender/`, `.auth/` (se generan con los pasos
  de abajo).
- Los ledgers de ejecución de los planes (`.superpowers/sdd/`, ignorados): informan, pero
  no hacen falta para verificar.
- **La rama `actualizacion-stack` de `amblema-front`: hasta que Fidel la suba a `origin`,
  solo existe en su máquina** y esta guía no se puede seguir en otra. La del backend sí está
  en `origin`.

## Requisitos

- Linux x86_64. **Las referencias de capturas son de Ubuntu 24.04** (sufijo `-linux`) con
  las fuentes del sistema de esa máquina; las fuentes web se abortan y cae la de reserva.
  En otra distribución, o con otras fuentes instaladas, las capturas pueden diferir. No se
  regeneran para «arreglarlo»: ver «Primera comprobación».
- Docker con Compose v2 (`docker compose`) y el usuario en el grupo `docker`.
- Node 22 en el host (Playwright; aquí 22.23.4) y git con acceso SSH a `github.com:amblemaorg`.
- 8 GB de RAM como mínimo, sin otros stacks pesados en marcha; unos 15 GB de disco.
- Puertos libres: `10505` (backend), `2007` (`ng serve`), `2008` (build servida), el de
  `mongo-express` que fije `.env` de la BD.

## 1. Repositorios

Los cuatro, como hermanos en la misma carpeta (los scripts usan rutas relativas como
`../../amblema---db/.env`):

```bash
mkdir -p ~/amblema && cd ~/amblema
git clone git@github.com:amblemaorg/amblema---db.git
git clone -b actualizacion-stack git@github.com:amblemaorg/amblema---backend.git
git clone -b actualizacion-stack git@github.com:amblemaorg/amblema-front.git
# Opcional, solo para comprobar que el seed no rompe la suite del backoffice:
git clone -b actualizacion-stack git@github.com:amblemaorg/amblema-backoffice.git
```

## 2. Base de datos (Mongo 5)

`amblema---db/.env` (valores locales inventados; el nombre del contenedor **tiene** que ser
`amblema_mongodb`, lo usan los scripts):

```dotenv
MONGO_INITDB_ROOT_USERNAME=<usuario-local>
MONGO_INITDB_ROOT_PASSWORD=<contraseña-local>
MONGO_INITDB_DATABASE=amblema
DB_CONTAINER_NAME=amblema_mongodb
MONGO_EXPRESS_CONTAINER_NAME=amblema_mongoexpress
MONGO_EXPRESS_PORT=8081
```

```bash
cd ~/amblema/amblema---db && docker compose up -d
docker network ls | grep amblema---db_db_network   # la red que usa el backend
```

No hace falta restaurar ninguna copia: `amblema_qa` la crea el seed. No uses
`backup-amblema-db.tar.gz` (antigua; Fidel la descartó).

## 3. Backend con el correo bloqueado

`amblema---backend/.env` (el nombre del contenedor sale de `INSTANCE`: **tiene** que quedar
`amblema_development_back`):

```dotenv
INSTANCE=development
BACK_PORT=10505
DB_NETWORK=amblema---db_db_network
DB_URL=mongodb://<usuario-local>:<contraseña-local>@mongo:27017/amblema?authSource=admin
TESTING_DB_URL=mongodb://<usuario-local>:<contraseña-local>@mongo:27017/amblema_testing?authSource=admin
E2E_DB_URL=mongodb://<usuario-local>:<contraseña-local>@mongo:27017/amblema_qa?authSource=admin
SERVER_URL=http://localhost:10505
JWT_SECRET_KEY=<cualquier-cadena-local>
# Correo: el override E2E los vacía; aquí pueden ir vacíos. Nunca credenciales reales.
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM=
SMTP_HOST=
SMTP_PORT=
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
GMAIL_FROM=
GMAIL_FROM_NAME=
VADEMECUM_JWT_SECRET_KEY=
VADEMECUM_WEB_URL=
```

Siempre con el override (apunta a `amblema_qa` y vacía todo el correo):

```bash
cd ~/amblema/amblema---backend
docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d --build
curl -s -X POST http://localhost:10505/test-email -H 'Content-Type: application/json' \
  -d '{"to":"nobody@example.invalid"}'
# Debe responder «SMTP credenciales no configuradas». Si no: parar, el correo no está bloqueado.
docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset --with-webcontent --with-yearbook --with-agenda
```

Nunca se llama a `/cron/*`. Usuarios del seed: coordinador y demás `qa-*@example.invalid` /
`QaUser26`; superadmin `qa-superadmin@example.invalid` / `QaAdm26!`.

## 4. Front: contenedor de desarrollo (Node 14, Angular 11)

```bash
cd ~/amblema/amblema-front
docker compose -f docker-compose.dev.yml up -d     # imagen node:14.21.3-bullseye, usuario 1000:1000
docker logs -f amblema-front-dev-qa                # primera vez: npm ci (varios minutos) y luego ng serve
```

Listo cuando el log dice `Compiled successfully` y `http://127.0.0.1:2007` responde. El
contenedor corre como `1000:1000`: si tu UID no es 1000, ajusta `user:` localmente (sin
commitear) o los ficheros de `node_modules` quedarán con otro dueño. Tras cualquier cambio
del lockfile: `docker exec amblema-front-dev-qa npm ci && docker restart amblema-front-dev-qa`.

## 5. Playwright

```bash
cd ~/amblema/amblema-front/e2e-playwright
npm ci
npx playwright install --with-deps chromium        # --with-deps pide sudo para las librerías del sistema
```

## 6. Builds del oráculo

Nunca con una suite en marcha, y nunca `--configuration=production`:

```bash
npm run build:dist        # ~3 min en caliente, ~9 en frío → .dist/ con .build-stamp
npm run build:prerender   # ~5 min → .prerender/ (necesita el backend con --with-webcontent)
```

Los dos fallan si el bundle apunta a `amblema.org/api` o si tocan el `dist/` versionado.

## 7. Verificar

```bash
npm run verify:dist             # seed + readonly contra :2008 + BD sin cambios. ~6 min
npm run verify:mutating:dist    # escrituras reales en amblema_qa, en serie. ~16 min
```

Tras arrancar o recrear el backend, la primera pasada puede fallar solo por colecciones
vacías nuevas (ver la tabla de fallos): repítela. Un cambio se da por bueno con **dos
pasadas seguidas en verde** de cada una. Resultado de
referencia (Angular 11, commit `e5b9c26b`; `verify:dist` revalidado con esta guía el 2026-12-17): `verify:dist` 67 pruebas,
`verify:mutating` 28. Cada plan actualiza estos números en `README.md`.

## Primera comprobación en una máquina nueva

Antes de usarla para verificar un salto, en el commit de cierre del último plan sin tocar
nada: `build:dist`, `build:prerender` y `verify:dist` dos veces. Si falla solo por capturas
que difieren en el dibujo de las letras (antialias, métricas), la máquina no sirve como
oráculo de capturas: **no regeneres referencias en la rama**. Usa esa máquina solo para
`prerender.spec.ts`, `mutating` (payloads) y pruebas sin captura, y deja las capturas a la
máquina de referencia, o habla con Fidel para mover las referencias a un contenedor de
Playwright común (`mcr.microsoft.com/playwright:v1.52.0-noble`).

## Qué falla y qué significa

| Mensaje | Causa | Qué hacer |
|---|---|---|
| `Rebuild it` (global-setup o `prerender.spec.ts`) | `.dist/` o `.prerender/` no corresponden al árbol actual | `npm run build:dist` / `build:prerender` |
| `The build references the production API` | build con `environment.prod.ts` | revisar la configuración; nunca `production` |
| login QA falla en `global-setup` | backend sin el override (no apunta a `amblema_qa`) o sin seed | paso 3 |
| falta el contenido web en `global-setup` | seed sin `--with-webcontent` | repetir el seed del paso 3 |
| `amblema_qa changed during the read-only suite` | una prueba `readonly` escribió | es un fallo real: investigar |
| `mail guard: the backend may send email` en `verify:mutating` | `/test-email` no da «credenciales no configuradas» | parar y revisar el override |
| `run-guard`: mutating mezclado con readonly | se lanzaron juntos | lanzar cada proyecto solo |
| clics del login interceptados (overlay) en `:2007` | `ng serve` con un error viejo tras `npm ci` | `docker restart amblema-front-dev-qa` |
| `network … not found` al levantar la BD o el backend | contenedores creados sobre una red Docker ya borrada (p. ej. tras `docker network prune`) | `docker compose … up -d --force-recreate` en `amblema---db` y luego en el backend (los datos de Mongo viven en `./backup`) |
| `/test-email` devuelve una página de error de Werkzeug | se llamó sin cuerpo JSON | usar el `curl` del paso 3 |
| `amblema_qa changed` con solo colecciones nuevas vacías (`> coordinator_evaluations 0 0`, `> teacher_coevaluations 0 0`) en la primera pasada tras arrancar el backend | mongoengine crea la colección al asegurar índices la primera vez en cada proceso; el seed hace `drop_database` | repetir `verify:dist`: con el backend ya caliente pasa (comprobado el 2026-12-17). El plan 2 (tarea 2) hace que la comparación ignore colecciones vacías |
| OOM en un build | RAM | parar otros contenedores; nunca build y suite a la vez |

## Varios agentes a la vez

Un entorno (BD `amblema_qa`, backend `:10505`, contenedor `amblema-front-dev-qa`) admite
**una sola ejecución de suite a la vez**: cada `verify*` y cada spec `mutating` resiembran
`amblema_qa`, y los saltos de Angular dependen del lockfile del salto anterior.

- En paralelo, sin problema: investigar versiones y changelogs, leer `src/`, escribir o
  revisar planes, preparar cambios en un worktree **sin ejecutar suites**.
- Ejecutar suites en paralelo exige otra máquina con su propio entorno montado con esta
  guía (y la comprobación de capturas de arriba).
- En una misma máquina, nunca dos stacks: los nombres de contenedor, los puertos y la BD
  están fijos en los scripts y en `.env`.
