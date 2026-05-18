# 📚 Sistema de Inventario Tecnológico Escolar

Aplicación web para gestionar el inventario tecnológico de un colegio (computadores, Smart TVs, tablets, proyectores, etc.), con control de salas, profesores custodios, garantías, préstamos a estudiantes, novedades, auditoría y un **centro de reportes** completo con exportación a CSV.

> Stack: **Hono** (backend en TypeScript), **Cloudflare Pages + D1** (despliegue serverless), **Vite** (build), **Tailwind CSS** + **Font Awesome** + **Chart.js** + **Axios** (CDN, sin build de frontend).

---

## 📑 Tabla de contenidos

1. [Funcionalidades](#-funcionalidades)
2. [Roles del sistema](#-roles-del-sistema)
3. [Tipos de reporte disponibles](#-tipos-de-reporte-disponibles)
4. [Estructura de archivos — ¿dónde está cada cosa?](#-estructura-de-archivos--dónde-está-cada-cosa)
5. [Cómo añadir cosas (campos, reportes, menús, imágenes, colores)](#-cómo-añadir-cosas)
6. [Cómo descargar el proyecto y subirlo a tu GitHub](#-cómo-descargar-el-proyecto-y-subirlo-a-tu-github)
7. [Cómo ejecutarlo en tu computador (servidor local)](#-cómo-ejecutarlo-en-tu-computador-servidor-local)
8. [Cómo subirlo a un servidor gratuito en internet](#-cómo-subirlo-a-un-servidor-gratuito-en-internet)
9. [URLs de la API (endpoints)](#-urls-de-la-api-endpoints)
10. [Resolución de problemas comunes](#-resolución-de-problemas-comunes)

---

## ✅ Funcionalidades

- 📊 **Dashboard** con KPIs, gráficos por tipo y por sala, garantías por vencer, novedades recientes.
- 💻 **Gestión de dispositivos**: alta, baja, edición, filtros por tipo / estado / sala.
- 🚪 **Gestión de salas** asignadas a un profesor custodio.
- 👨‍🏫 **Gestión de profesores** con departamento y documento.
- 📋 **Novedades** (trazabilidad inmutable: mantenimiento, traslado, baja, etc.).
- 🛡️ **Garantías** con seguimiento de vencimiento.
- 🤝 **Préstamos internos** a estudiantes (privado por profesor).
- 📝 **Actas y adjuntos** asociados a novedades.
- 🔍 **Log de auditoría** inmutable de todas las acciones críticas.
- 📥 **Centro de reportes** con **+12 tipos** distintos y exportación a CSV.
- 📤 **Solicitudes de reporte** que cualquier rol puede enviar al Tesorero.

---

## 👥 Roles del sistema

| Rol           | Acceso                                                                 |
|---------------|------------------------------------------------------------------------|
| **Tesorero**  | Acceso TOTAL. Único que puede crear, editar, dar de baja y aprobar solicitudes. |
| **Rector**    | Dashboard general, ver garantías, ver auditoría, **solicitar reportes**. |
| **Contador**  | Dashboard financiero, **solicitar reportes**.                          |
| **Profesor**  | Dashboard de su sala, dispositivos de su sala, garantías, préstamos, su auditoría, **solicitar reportes**. |

> Los **profesores** ahora también pueden solicitar reportes (igual que rector y contador). El **tesorero** es quien recibe, aprueba o rechaza las solicitudes y luego genera el reporte real.

Credenciales de prueba (definidas en `migrations/0002_seed_data.sql`):
- Email: `tesorero@colegio.edu.co` / cualquier contraseña (no se valida en demo)
- Rol se selecciona en el login

---

## 📋 Tipos de reporte disponibles

Dentro de **Tesorero → Reportes → "Tipo de Reporte"** hay 4 grupos:

### 📋 Generales
- Inventario Completo
- Reporte de Garantías
- Reporte por Sala
- **Reporte Financiero** (valores agrupados por tipo, sala y propietario) 🆕
- **Reporte de Novedades** 🆕
- **Reporte de Préstamos** 🆕
- **Reporte de Profesores** (con número de salas y dispositivos a cargo) 🆕
- Log de Auditoría

### 💻 Por Tipo de Dispositivo (dinámico, salen del catálogo) 🆕
- Reporte de Smart TV
- Reporte de Computador de Escritorio
- Reporte de Laptop / Portátil
- Reporte de Tablet
- Reporte de Proyector
- … y cualquier tipo que añadas en el catálogo aparece automáticamente.

### 🔄 Por Estado del Dispositivo 🆕
- Dispositivos Activos
- Dispositivos En Mantenimiento
- Dispositivos Dados de Baja

### 🏢 Por Propietario 🆕
- Propietario: Institución Educativa
- Propietario: Alcaldía Municipal
- Propietario: Donación
- … cualquier propietario del catálogo.

**Todos** los reportes tienen botón **"Exportar CSV"** que descarga directamente en Excel/Open Office.

---

## 📁 Estructura de archivos — ¿dónde está cada cosa?

```
webapp/
├── src/
│   ├── index.tsx              ← 🎨 TODO el frontend (HTML+JS) y el menú lateral
│   ├── renderer.tsx           ← Plantilla HTML base (head, body, scripts)
│   └── routes/                ← 🚀 BACKEND: endpoints de la API
│       ├── dispositivos.ts    ← /api/dispositivos (CRUD)
│       ├── catalogos.ts       ← /api/catalogos (tipos, propietarios, salas, profesores, usuarios, SOLICITUDES de reporte)
│       ├── novedades.ts       ← /api/novedades
│       ├── prestamos.ts       ← /api/prestamos
│       └── reportes.ts        ← /api/reportes (TODOS los tipos de reporte)
│
├── public/
│   └── static/
│       └── style.css          ← CSS personalizado (mínimo, casi todo es Tailwind inline)
│
├── migrations/                ← 🗄️ Base de datos (SQLite / D1)
│   ├── 0001_initial_schema.sql ← Crea tablas
│   └── 0002_seed_data.sql      ← Datos de ejemplo (profesores, dispositivos, etc.)
│
├── ecosystem.config.cjs       ← Configuración PM2 (para correr local)
├── wrangler.jsonc             ← Configuración Cloudflare (D1, nombre del proyecto)
├── vite.config.ts             ← Build config
├── package.json               ← Dependencias y scripts npm
├── tsconfig.json              ← TypeScript config
└── README.md                  ← (este archivo)
```

### 🔍 Para encontrar rápido lo que quieres editar:

| Quiero modificar...                          | Voy a...                                                              |
|----------------------------------------------|-----------------------------------------------------------------------|
| El **menú lateral** de un rol                | `src/index.tsx`, busca `Tesorero: { nav: ...`, `Rector:`, `Profesor:` (línea ~795) |
| Los **tipos de reporte** disponibles         | `src/index.tsx` busca `<select id="tipo-reporte"`  (línea ~444) |
| Las opciones del **formulario de solicitud** | `src/index.tsx` busca `<select id="sol-tipo"`  (línea ~492) |
| La **lógica** de generación de reportes      | `src/index.tsx` función `generarReporte()`  (línea ~1650) |
| Añadir un **nuevo endpoint** de reporte      | `src/routes/reportes.ts`                                              |
| Añadir un **nuevo endpoint** de cualquier otra cosa | `src/routes/XXXX.ts` (importarlo luego en `src/index.tsx` línea ~7) |
| **Colores / estilos / botones**              | `src/index.tsx` dentro del `<style>` (línea ~30-180) y el CSS inline en cada sección |
| El **logo / título / favicon**               | `src/renderer.tsx` (el `<head>` HTML) y `src/index.tsx` busca `<h1>` con el título |
| Las **tablas de la base de datos**           | Editar `migrations/0001_initial_schema.sql` o crear `migrations/0003_xxx.sql` |
| Los **datos de prueba**                      | `migrations/0002_seed_data.sql`                                        |
| El **puerto** o configuración local          | `ecosystem.config.cjs` y `package.json` script `dev:sandbox`           |
| El **nombre del proyecto en Cloudflare**     | `wrangler.jsonc` y `package.json` scripts                              |

---

## ➕ Cómo añadir cosas

### A) Añadir un **nuevo tipo de reporte**

1. **Backend** — abre `src/routes/reportes.ts` y añade un nuevo bloque al final (antes del `export default`):

```ts
// REPORTE PERSONALIZADO: dispositivos comprados después de cierta fecha
reportes.get('/comprados-desde/:fecha', async (c) => {
  try {
    const fecha = c.req.param('fecha')  // ej: 2024-01-01
    const result = await c.env.DB.prepare(`
      SELECT d.codigo_patrimonial, d.marca, d.modelo, td.nombre_tipo,
             d.fecha_adquisicion, d.valor_adquisicion
      FROM dispositivos d
      LEFT JOIN tipos_dispositivo td ON d.tipo_id = td.id
      WHERE d.fecha_adquisicion >= ?
      ORDER BY d.fecha_adquisicion DESC
    `).bind(fecha).all()
    return c.json({ success: true, data: result.results })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})
```

2. **Frontend** — abre `src/index.tsx`:
   - Añade la opción al `<select id="tipo-reporte">` (busca `optgroup` y añade un `<option>`).
   - En la función `generarReporte()`, añade un `else if` para tu tipo:
   ```js
   }else if(tipo==='comprados-2024'){
     url='/api/reportes/comprados-desde/2024-01-01';
     titulo='Dispositivos comprados en 2024';
     headers='<tr><th>Código</th><th>Marca</th><th>Modelo</th><th>Tipo</th><th>Fecha</th><th>Valor</th></tr>';
   }
   ```
   - Añade el bloque `bodyHTML` para pintar las filas.

3. Reconstruye: `npm run build` y reinicia: `pm2 restart inventario-escolar`.

### B) Añadir un **nuevo tipo de dispositivo** (Smart TV nuevo, etc.)

> No necesitas tocar código. Entra como **Tesorero** → **Catálogos → Tipos de Dispositivo → Agregar**. Aparecerá automáticamente como opción de filtro y como reporte "Reporte de XXX".

### C) Añadir un **nuevo rol**

1. En `migrations/0001_initial_schema.sql` (o en una migración nueva `0003_xxx.sql`) inserta el rol:
   ```sql
   INSERT INTO roles (nombre_rol, descripcion) VALUES ('Coordinador', 'Coordinador académico');
   ```
2. En `src/index.tsx` busca el objeto `roleConfig` (línea ~795) y añade tu rol:
   ```js
   Coordinador: {
     nav: [
       { section: 'Principal', items: [{ id: 'dashboard', icon: 'fa-tachometer-alt', label: 'Inicio' }] },
       { section: 'Reportes', items: [{ id: 'solicitar-reporte', icon: 'fa-file-signature', label: 'Solicitar Reporte' }] },
     ],
     defaultPage: 'dashboard',
     puedeEditar: false,
     puedeBorrarCatalogos: false,
   },
   ```
3. Añádelo al `<select>` del login (línea ~725).

### D) Cambiar **imágenes / logo / favicon**

- **Favicon**: añade tu archivo en `public/static/favicon.ico` y en `src/renderer.tsx` agrega dentro del `<head>`:
  ```html
  <link rel="icon" type="image/x-icon" href="/static/favicon.ico" />
  ```
- **Logo en el header**: en `src/index.tsx` busca el `<h1>` del header (donde dice "Inventario Tecnológico") y reemplaza por:
  ```html
  <img src="/static/logo.png" alt="Logo" style="height:40px;" />
  ```
  Sube tu imagen a `public/static/logo.png`.
- **Imágenes en cualquier parte**: cualquier archivo dentro de `public/static/` queda accesible como `/static/nombre.png`.

### E) Cambiar **colores principales**

En `src/index.tsx` el color azul corporativo es `#1e3a8a`. Haz **Buscar y reemplazar** (Ctrl+H) por el color que quieras. Ej: `#dc2626` para rojo. Los degradados están en el CSS al inicio del archivo (línea ~30).

### F) Añadir un **campo nuevo a un dispositivo** (ej: número de inventario externo)

1. Crear migración `migrations/0003_add_inv_externo.sql`:
   ```sql
   ALTER TABLE dispositivos ADD COLUMN inventario_externo VARCHAR(50);
   ```
2. Aplicar: `npm run db:migrate:local`
3. En `src/routes/dispositivos.ts` añade el campo en INSERT/UPDATE.
4. En `src/index.tsx` añade el input en el modal de dispositivo (busca `id="modal-dispositivo"`).
5. Reconstruir: `npm run build` y reiniciar.

---

## 📥 Cómo descargar el proyecto y subirlo a tu GitHub

### 1) Descargar el código fuente

El proyecto ya está en una carpeta con git. Para descargarlo a tu PC:

**Opción A — desde el sandbox** (si aún tienes acceso): descarga el `.tar.gz` que tienes y descomprímelo.

**Opción B — usando git** (recomendado, sin sandbox):
```bash
# Si lo tienes en alguna URL de git (Genspark, GitHub, etc.)
git clone https://github.com/TU_USUARIO/tu-repo.git inventario-escolar
cd inventario-escolar
```

### 2) Crear un repositorio nuevo en tu GitHub

1. Entra a https://github.com/new
2. Nombre sugerido: `inventario-tecnologico-escolar`
3. Marca **Public** o **Private** según prefieras
4. **NO** marques "Add README" (ya hay uno)
5. Click **Create repository**

### 3) Subir tu código a ese repositorio nuevo

Abre una terminal en la carpeta del proyecto (donde está `package.json`) y ejecuta:

```bash
# Limpiar cualquier remote anterior
git remote remove origin 2>/dev/null

# Conectar a tu nuevo repo (cambia TU_USUARIO y TU_REPO)
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git

# Asegurarte de estar en la rama main
git branch -M main

# Subir todo
git push -u origin main
```

GitHub te pedirá usuario y un **Personal Access Token** (no la contraseña). Genera uno en:
https://github.com/settings/tokens → "Generate new token (classic)" → marca `repo` → copia el token y úsalo como contraseña.

### 4) Trabajar desde tu PC en adelante

Cada vez que cambies algo:
```bash
git add .
git commit -m "describe lo que cambiaste"
git push
```

---

## 💻 Cómo ejecutarlo en tu computador (servidor local)

### Requisitos previos

1. **Node.js 18 o superior** — descárgalo de https://nodejs.org (instala la versión "LTS").
2. **Git** (opcional, para versionar) — https://git-scm.com.
3. Un editor: **Visual Studio Code** recomendado (https://code.visualstudio.com).

### Pasos

```bash
# 1) Clona o descomprime el proyecto
cd inventario-escolar

# 2) Instala dependencias (la primera vez, ~2 minutos)
npm install

# 3) Crea la base de datos local con datos de prueba
npm run db:migrate:local
npm run db:seed

# 4) Construye el proyecto
npm run build

# 5a) Modo desarrollo con hot-reload (sin D1, no recomendado)
npm run dev

# 5b) Modo más fiel a producción (con D1 local) — RECOMENDADO
npx wrangler pages dev dist --d1=inventario-escolar-production --local --ip 0.0.0.0 --port 3000
```

Abre en el navegador: **http://localhost:3000**

### Comandos útiles del proyecto

```bash
npm run build          # Compila para producción
npm run dev            # Modo desarrollo (Vite, sin D1)
npm run db:migrate:local   # Aplica migraciones SQL a la BD local
npm run db:seed        # Carga datos de prueba
npm run db:reset       # Borra y recrea la BD local desde cero
npm run deploy         # Publica a Cloudflare Pages
```

### Usando PM2 (servidor que se reinicia solo)

PM2 mantiene la app corriendo incluso si cierras la terminal:

```bash
npm install -g pm2
npm run build
pm2 start ecosystem.config.cjs
pm2 logs inventario-escolar --nostream   # ver logs
pm2 restart inventario-escolar           # reiniciar
pm2 stop inventario-escolar              # detener
pm2 startup && pm2 save                  # arrancar al iniciar el PC (Linux/macOS)
```

---

## 🌐 Cómo subirlo a un servidor gratuito en internet

### ✨ Opción 1 — Cloudflare Pages (RECOMENDADA, totalmente gratis)

**Es la opción ideal porque el proyecto ya está hecho para Cloudflare.** Free tier con 100,000 requests/día, dominio HTTPS gratis, base de datos D1 gratis (5 GB).

#### Paso a paso

1. **Crea cuenta** en https://dash.cloudflare.com/sign-up (gratis).

2. **Instala Wrangler** (CLI oficial) en tu PC:
   ```bash
   npm install -g wrangler
   wrangler login    # Abre el navegador, inicia sesión y autoriza
   ```

3. **Crea la base de datos D1** en Cloudflare:
   ```bash
   npx wrangler d1 create inventario-escolar-production
   ```
   Esto devuelve un `database_id`. **Cópialo** y pégalo en `wrangler.jsonc`:
   ```jsonc
   {
     "d1_databases": [
       {
         "binding": "DB",
         "database_name": "inventario-escolar-production",
         "database_id": "PEGA_AQUÍ_EL_ID_QUE_TE_DIO"
       }
     ]
   }
   ```

4. **Aplica las migraciones en la base de datos REMOTA**:
   ```bash
   npx wrangler d1 migrations apply inventario-escolar-production
   npx wrangler d1 execute inventario-escolar-production --file=./migrations/0002_seed_data.sql
   ```

5. **Crea el proyecto en Cloudflare Pages** (solo la primera vez):
   ```bash
   npx wrangler pages project create inventario-escolar --production-branch main --compatibility-date 2024-01-01
   ```

6. **Despliega** ⭐:
   ```bash
   npm run build
   npx wrangler pages deploy dist --project-name inventario-escolar
   ```

   ¡Listo! Te dará una URL tipo `https://inventario-escolar.pages.dev`.

7. **Actualizar la app** cuando hagas cambios: repite `npm run build && npx wrangler pages deploy dist --project-name inventario-escolar`.

#### Conectar a tu repo de GitHub (despliegue automático)

En el dashboard de Cloudflare → Pages → Tu proyecto → **Settings → Builds & deployments → Connect to Git**. Cada `git push` desplegará automáticamente.

### 🔧 Opción 2 — Tu propio servidor (VPS, Raspberry Pi, casa)

Si quieres usar un servidor propio (un PC viejo en casa, un VPS, etc.):

```bash
# 1) Instala Node.js 18+ y PM2
sudo apt update && sudo apt install nodejs npm git -y
sudo npm install -g pm2

# 2) Clona tu repo
git clone https://github.com/TU_USUARIO/tu-repo.git
cd tu-repo

# 3) Instala dependencias y construye
npm install
npm run build
npm run db:migrate:local
npm run db:seed

# 4) Inicia con PM2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # autoarranque al reiniciar la máquina

# 5) (Opcional) abrir el puerto 3000 en el firewall
sudo ufw allow 3000/tcp
```

Para que sea **accesible desde internet**, dos opciones:

- **Cloudflare Tunnel** (gratis, sin abrir puertos):
  ```bash
  # instala cloudflared, luego:
  cloudflared tunnel --url http://localhost:3000
  ```
  Te da una URL HTTPS pública.

- **Nginx + dominio propio**: configurar reverse proxy desde el puerto 80/443 al 3000.

### ☁️ Otras opciones gratuitas

| Plataforma            | Cómo                                             | Notas |
|-----------------------|--------------------------------------------------|-------|
| **Vercel**            | Conecta tu repo de GitHub. Detecta Vite/Hono.   | Necesitas migrar D1 a otra DB (Vercel KV o Supabase). |
| **Netlify**           | Igual que Vercel.                                | Mismo tema con la BD.                                 |
| **Render**            | Plan free de 750 hrs/mes.                        | Sirve para Node tradicional.                          |
| **Railway**           | $5 USD de crédito gratis al mes.                 | Soporta SQLite con volúmenes.                         |
| **Fly.io**            | Plan free generoso.                              | Despliegue Docker, soporta SQLite.                    |

> **Recomendación:** quédate con **Cloudflare Pages**. Es la única que no requiere cambiar nada del código y es 100% gratis para este proyecto.

---

## 🌐 URLs de la API (endpoints)

Base: `https://tu-dominio.pages.dev/api`

### Dispositivos
- `GET    /api/dispositivos` — listar (acepta `?sala_id=&tipo_id=&estado_id=`)
- `POST   /api/dispositivos` — crear
- `PUT    /api/dispositivos/:id` — editar
- `DELETE /api/dispositivos/:id` — baja lógica

### Reportes
| Endpoint                                       | Descripción                                                |
|------------------------------------------------|------------------------------------------------------------|
| `GET /api/reportes/dashboard`                  | Métricas para el dashboard del tesorero/rector             |
| `GET /api/reportes/dashboard-profesor?sala_id=`| Métricas de la sala de un profesor                         |
| `GET /api/reportes/inventario-completo?sala_id=` | Inventario completo (con o sin filtro de sala)           |
| `GET /api/reportes/por-sala/:sala_id`          | Detalle de una sala                                        |
| `GET /api/reportes/por-tipo/:tipo_id?sala_id=` | 🆕 Dispositivos de un tipo (ej. Smart TV)                  |
| `GET /api/reportes/por-estado/:estado_id`      | 🆕 Dispositivos por estado                                 |
| `GET /api/reportes/por-propietario/:prop_id`   | 🆕 Dispositivos por propietario                            |
| `GET /api/reportes/financiero`                 | 🆕 Valores agrupados por tipo/sala/propietario             |
| `GET /api/reportes/novedades?tipo_novedad_id=&sala_id=&desde=&hasta=` | 🆕 Reporte de novedades         |
| `GET /api/reportes/prestamos?estado=`          | 🆕 Reporte de préstamos                                    |
| `GET /api/reportes/profesores`                 | 🆕 Listado de profesores con cargas                        |
| `GET /api/reportes/garantias?sala_id=`         | Reporte de garantías                                       |
| `GET /api/reportes/auditoria?limit=&usuario_id=` | Log de auditoría                                         |

### Catálogos
- `GET/POST/DELETE /api/catalogos/tipos-dispositivo`
- `GET/POST/DELETE /api/catalogos/propietarios`
- `GET/POST/DELETE /api/catalogos/estados`
- `GET             /api/catalogos/tipos-novedad`
- `GET/POST/PUT/DELETE /api/catalogos/salas`
- `GET/POST/PUT    /api/catalogos/profesores`
- `GET/POST        /api/catalogos/usuarios`
- `PUT /api/catalogos/usuarios/:id/password` — cambiar contraseña
- `PUT /api/catalogos/usuarios/:id/toggle`  — activar/desactivar

### Solicitudes de reporte
- `GET  /api/catalogos/solicitudes-reporte` — listar
- `POST /api/catalogos/solicitudes-reporte` — crear (cualquier rol)
- `PUT  /api/catalogos/solicitudes-reporte/:id/aprobar` — solo tesorero
- `PUT  /api/catalogos/solicitudes-reporte/:id/rechazar` — solo tesorero

### Otros
- `GET/POST /api/novedades`
- `GET/POST /api/prestamos`
- `PUT      /api/prestamos/:id/devolver`

---

## 🛠️ Resolución de problemas comunes

### "Error: D1 database not found" al hacer build
Ejecuta antes: `npx wrangler d1 create inventario-escolar-production` y copia el ID a `wrangler.jsonc`.

### El puerto 3000 está ocupado
```bash
fuser -k 3000/tcp   # Linux/macOS
# o cambia el puerto en ecosystem.config.cjs
```

### Página en blanco / no carga
1. Revisa logs: `pm2 logs inventario-escolar --nostream`
2. Reconstruye: `npm run build && pm2 restart inventario-escolar`
3. Borra cache del navegador (Ctrl+Shift+R).

### Los datos no aparecen
La base de datos local no está sembrada. Ejecuta:
```bash
npm run db:reset
```

### El despliegue a Cloudflare falla con "project not found"
Crea el proyecto primero:
```bash
npx wrangler pages project create inventario-escolar --production-branch main --compatibility-date 2024-01-01
```

### "Authentication failed" en wrangler
Reinicia sesión: `wrangler logout && wrangler login`.

### Cambios en `wrangler.jsonc` no se aplican
Limpia caché: `rm -rf .wrangler && npm run build`.

---

## 📌 Estado actual

- ✅ **Activo y funcional** localmente.
- ✅ Build sin errores.
- ✅ Todos los endpoints probados.
- 📝 **Pendientes opcionales** que podrías añadir más adelante:
  - Autenticación real con JWT (ahora el login es solo selector de rol).
  - Subida real de archivos a R2 (actas con PDF).
  - Notificaciones por email cuando una garantía vence.
  - Generación de PDF (no solo CSV) de los reportes.
  - Códigos QR para etiquetar físicamente los dispositivos.

---

## 📞 Soporte

Si algo no funciona:
1. Revisa la sección [Resolución de problemas](#-resolución-de-problemas-comunes).
2. Revisa los logs: `pm2 logs inventario-escolar --nostream`.
3. Verifica que la base de datos esté creada: `npx wrangler d1 execute inventario-escolar-production --local --command "SELECT COUNT(*) FROM dispositivos"`.

---

**Última actualización:** Mayo 2026
**Tech Stack:** Hono 4 + TypeScript + Cloudflare Pages + D1 + Vite 6 + Tailwind (CDN) + Font Awesome + Chart.js + Axios
