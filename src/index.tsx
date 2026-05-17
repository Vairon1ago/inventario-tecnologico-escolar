import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import dispositivos from './routes/dispositivos'
import catalogos from './routes/catalogos'
import novedades from './routes/novedades'
import prestamos from './routes/prestamos'
import reportes from './routes/reportes'

type Bindings = { DB: D1Database }

const app = new Hono<{ Bindings: Bindings }>()

// CORS
app.use('/api/*', cors({ origin: '*', allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }))

// API Routes
app.route('/api/dispositivos', dispositivos)
app.route('/api/catalogos', catalogos)
app.route('/api/novedades', novedades)
app.route('/api/prestamos', prestamos)
app.route('/api/reportes', reportes)

// Auth endpoint (demo)
app.post('/api/auth/login', async (c) => {
  try {
    const { email, password } = await c.req.json()
    const user = await c.env.DB.prepare(`
      SELECT u.*, r.nombre_rol FROM usuarios u 
      LEFT JOIN roles r ON u.rol_id = r.id 
      WHERE u.email = ? AND u.password_hash = ? AND u.activo = 1`).bind(email, password).first() as any
    if (!user) return c.json({ success: false, error: 'Credenciales incorrectas' }, 401)
    return c.json({ success: true, data: { id: user.id, nombre: user.nombre_completo, email: user.email, rol: user.nombre_rol, rol_id: user.rol_id } })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }))

// Static files
app.use('/static/*', serveStatic({ root: './' }))

// SPA - Servir index.html para todas las rutas del frontend
app.get('*', async (c) => {
  return c.html(getHTML())
})

function getHTML(): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sistema de Inventario Tecnológico Escolar</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css">
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <style>
    :root {
      --primary: #1e40af;
      --primary-dark: #1e3a8a;
      --accent: #3b82f6;
      --success: #16a34a;
      --warning: #d97706;
      --danger: #dc2626;
    }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f1f5f9; }
    .sidebar { width: 260px; min-height: 100vh; background: linear-gradient(180deg, #1e3a8a 0%, #1e40af 50%, #1d4ed8 100%); transition: all 0.3s ease; }
    .sidebar-link { display: flex; align-items: center; gap: 10px; padding: 10px 20px; color: #bfdbfe; border-radius: 8px; margin: 2px 8px; cursor: pointer; transition: all 0.2s; text-decoration: none; }
    .sidebar-link:hover, .sidebar-link.active { background: rgba(255,255,255,0.15); color: #fff; }
    .sidebar-link i { width: 20px; text-align: center; }
    .card { background: white; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); padding: 24px; }
    .stat-card { background: white; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); padding: 20px; border-left: 4px solid; }
    .badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .badge-green { background: #dcfce7; color: #166534; }
    .badge-red { background: #fee2e2; color: #991b1b; }
    .badge-yellow { background: #fef9c3; color: #92400e; }
    .badge-blue { background: #dbeafe; color: #1e40af; }
    .badge-gray { background: #f1f5f9; color: #475569; }
    .btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; border: none; transition: all 0.2s; }
    .btn-primary { background: #1e40af; color: white; }
    .btn-primary:hover { background: #1e3a8a; }
    .btn-success { background: #16a34a; color: white; }
    .btn-success:hover { background: #15803d; }
    .btn-warning { background: #d97706; color: white; }
    .btn-danger { background: #dc2626; color: white; }
    .btn-outline { background: white; color: #374151; border: 1px solid #d1d5db; }
    .btn-outline:hover { background: #f9fafb; }
    .btn-sm { padding: 5px 10px; font-size: 12px; }
    input, select, textarea { width: 100%; padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; outline: none; transition: border 0.2s; }
    input:focus, select:focus, textarea:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.15); }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { background: #f8fafc; padding: 10px 14px; text-align: left; font-weight: 600; color: #374151; border-bottom: 1px solid #e2e8f0; }
    td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; color: #374151; }
    tr:hover td { background: #f8fafc; }
    .modal-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; align-items: center; justify-content: center; }
    .modal-overlay.show { display: flex; }
    .modal { background: white; border-radius: 16px; padding: 28px; width: 90%; max-width: 600px; max-height: 90vh; overflow-y: auto; position: relative; }
    .modal-lg { max-width: 850px; }
    .login-screen { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #3b82f6 100%); }
    .sidebar-section { font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #60a5fa; padding: 16px 20px 4px; text-transform: uppercase; }
    .page { display: none; }
    .page.active { display: block; }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 5px; }
    .tab-btn { padding: 8px 16px; border: none; background: transparent; cursor: pointer; border-bottom: 3px solid transparent; font-size: 14px; font-weight: 500; color: #6b7280; transition: all 0.2s; }
    .tab-btn.active { color: #1e40af; border-bottom-color: #1e40af; }
    .empty-state { text-align: center; padding: 60px 20px; color: #9ca3af; }
    .empty-state i { font-size: 48px; margin-bottom: 16px; display: block; }
    #toast-container { position: fixed; top: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 8px; }
    .toast { background: white; border-radius: 10px; padding: 14px 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 10px; min-width: 280px; animation: slideIn 0.3s ease; border-left: 4px solid; }
    .toast-success { border-left-color: #16a34a; }
    .toast-error { border-left-color: #dc2626; }
    .toast-info { border-left-color: #3b82f6; }
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    .spinner { width: 20px; height: 20px; border: 2px solid #e2e8f0; border-top: 2px solid #3b82f6; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .chart-container { position: relative; height: 280px; }
    ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #f1f5f9; } ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
    .garantia-vence { background: #fef9c3; }
    .garantia-vencida { background: #fee2e2; }
    @media (max-width: 768px) { .sidebar { position: fixed; left: -260px; z-index: 100; } .sidebar.open { left: 0; } }
  </style>
</head>
<body>

<!-- TOAST CONTAINER -->
<div id="toast-container"></div>

<!-- LOGIN SCREEN -->
<div id="login-screen" class="login-screen">
  <div class="card" style="width:420px;max-width:95vw;">
    <div style="text-align:center;margin-bottom:32px;">
      <div style="font-size:48px;margin-bottom:12px;">🏫</div>
      <h1 style="font-size:22px;font-weight:700;color:#1e3a8a;margin-bottom:4px;">Sistema de Inventario</h1>
      <p style="color:#64748b;font-size:14px;">Tecnológico Escolar</p>
    </div>
    <div class="form-group">
      <label>Correo Electrónico</label>
      <input type="email" id="login-email" placeholder="admin@colegio.edu.co" value="admin@colegio.edu.co">
    </div>
    <div class="form-group">
      <label>Contraseña</label>
      <input type="password" id="login-pass" placeholder="••••••••" value="admin123">
    </div>
    <button class="btn btn-primary" style="width:100%;justify-content:center;padding:12px;" onclick="login()">
      <i class="fas fa-sign-in-alt"></i> Ingresar al Sistema
    </button>
    <div style="margin-top:20px;padding:14px;background:#f0f9ff;border-radius:8px;font-size:12px;color:#1e40af;">
      <strong>Usuarios demo:</strong><br>
      👤 Tesorero: admin@colegio.edu.co / admin123<br>
      👤 Profesor: jgarcia@colegio.edu.co / prof123<br>
      👤 Rector: rector@colegio.edu.co / rector123
    </div>
  </div>
</div>

<!-- MAIN APP -->
<div id="main-app" style="display:none;display:flex;" class="flex">
  <!-- SIDEBAR -->
  <aside class="sidebar" id="sidebar">
    <div style="padding:20px;border-bottom:1px solid rgba(255,255,255,0.1);">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:28px;">🖥️</span>
        <div>
          <div style="color:white;font-weight:700;font-size:14px;">Inventario Tec.</div>
          <div style="color:#93c5fd;font-size:11px;" id="sidebar-user-info">Sistema Escolar</div>
        </div>
      </div>
    </div>

    <nav style="padding:12px 0;">
      <div class="sidebar-section">Principal</div>
      <a class="sidebar-link active" onclick="navigate('dashboard')" id="nav-dashboard">
        <i class="fas fa-tachometer-alt"></i> Dashboard
      </a>

      <div class="sidebar-section">Inventario</div>
      <a class="sidebar-link" onclick="navigate('dispositivos')" id="nav-dispositivos">
        <i class="fas fa-laptop"></i> Dispositivos
      </a>
      <a class="sidebar-link" onclick="navigate('salas')" id="nav-salas">
        <i class="fas fa-door-open"></i> Salas
      </a>
      <a class="sidebar-link" onclick="navigate('profesores')" id="nav-profesores">
        <i class="fas fa-chalkboard-teacher"></i> Profesores
      </a>

      <div class="sidebar-section">Trazabilidad</div>
      <a class="sidebar-link" onclick="navigate('novedades')" id="nav-novedades">
        <i class="fas fa-history"></i> Novedades
      </a>
      <a class="sidebar-link" onclick="navigate('actas')" id="nav-actas">
        <i class="fas fa-file-alt"></i> Actas
      </a>
      <a class="sidebar-link" onclick="navigate('garantias')" id="nav-garantias">
        <i class="fas fa-shield-alt"></i> Garantías
      </a>

      <div class="sidebar-section">Operación</div>
      <a class="sidebar-link" onclick="navigate('prestamos')" id="nav-prestamos">
        <i class="fas fa-handshake"></i> Préstamos
      </a>

      <div class="sidebar-section">Reportes</div>
      <a class="sidebar-link" onclick="navigate('reportes')" id="nav-reportes">
        <i class="fas fa-chart-bar"></i> Reportes
      </a>
      <a class="sidebar-link" onclick="navigate('auditoria')" id="nav-auditoria">
        <i class="fas fa-search"></i> Auditoría
      </a>

      <div class="sidebar-section">Catálogos</div>
      <a class="sidebar-link" onclick="navigate('catalogos')" id="nav-catalogos">
        <i class="fas fa-tags"></i> Catálogos
      </a>
    </nav>

    <div style="padding:20px;margin-top:auto;border-top:1px solid rgba(255,255,255,0.1);">
      <button class="btn btn-outline" style="width:100%;justify-content:center;font-size:13px;" onclick="logout()">
        <i class="fas fa-sign-out-alt"></i> Cerrar Sesión
      </button>
    </div>
  </aside>

  <!-- MAIN CONTENT -->
  <main style="flex:1;overflow-y:auto;min-height:100vh;">
    <!-- TOPBAR -->
    <header style="background:white;padding:14px 24px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 1px 3px rgba(0,0,0,0.08);position:sticky;top:0;z-index:50;">
      <div style="display:flex;align-items:center;gap:16px;">
        <button onclick="toggleSidebar()" style="background:none;border:none;cursor:pointer;font-size:18px;color:#64748b;">
          <i class="fas fa-bars"></i>
        </button>
        <h2 style="font-size:18px;font-weight:700;color:#1e3a8a;" id="page-title">Dashboard</h2>
      </div>
      <div style="display:flex;align-items:center;gap:12px;">
        <span style="font-size:13px;color:#64748b;" id="user-display"></span>
        <span class="badge badge-blue" id="role-display"></span>
      </div>
    </header>

    <div style="padding:24px;">

      <!-- DASHBOARD PAGE -->
      <section id="page-dashboard" class="page active">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:24px;" id="stats-grid"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px;">
          <div class="card">
            <h3 style="font-weight:700;margin-bottom:16px;color:#1e3a8a;"><i class="fas fa-chart-pie mr-2"></i> Dispositivos por Tipo</h3>
            <div class="chart-container"><canvas id="chart-tipo"></canvas></div>
          </div>
          <div class="card">
            <h3 style="font-weight:700;margin-bottom:16px;color:#1e3a8a;"><i class="fas fa-chart-bar mr-2"></i> Dispositivos por Sala</h3>
            <div class="chart-container"><canvas id="chart-sala"></canvas></div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
          <div class="card">
            <h3 style="font-weight:700;margin-bottom:16px;color:#1e3a8a;"><i class="fas fa-bell"></i> Novedades Recientes</h3>
            <div id="novedades-recientes-list"></div>
          </div>
          <div class="card">
            <h3 style="font-weight:700;margin-bottom:16px;color:#f59e0b;"><i class="fas fa-exclamation-triangle"></i> Garantías por Vencer</h3>
            <div id="garantias-vencer-list"></div>
          </div>
        </div>
      </section>

      <!-- DISPOSITIVOS PAGE -->
      <section id="page-dispositivos" class="page">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;gap:10px;flex:1;flex-wrap:wrap;">
            <input type="text" id="search-dispositivos" placeholder="🔍 Buscar por código, marca, modelo, serie..." style="max-width:320px;" oninput="loadDispositivos()">
            <select id="filter-estado" onchange="loadDispositivos()" style="max-width:180px;">
              <option value="">Todos los estados</option>
            </select>
            <select id="filter-sala" onchange="loadDispositivos()" style="max-width:200px;">
              <option value="">Todas las salas</option>
            </select>
          </div>
          <button class="btn btn-primary" onclick="openModalDispositivo()" id="btn-nuevo-dispositivo">
            <i class="fas fa-plus"></i> Nuevo Dispositivo
          </button>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table id="tabla-dispositivos">
              <thead>
                <tr>
                  <th>Código Patrimonial</th>
                  <th>Tipo</th>
                  <th>Marca / Modelo</th>
                  <th>Estado</th>
                  <th>Sala Actual</th>
                  <th>Custodio</th>
                  <th>Valor</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody id="dispositivos-body"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- SALAS PAGE -->
      <section id="page-salas" class="page">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Salas y Ubicaciones</h3>
          <button class="btn btn-primary" onclick="openModalSala()"><i class="fas fa-plus"></i> Nueva Sala</button>
        </div>
        <div id="salas-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;"></div>
      </section>

      <!-- PROFESORES PAGE -->
      <section id="page-profesores" class="page">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Profesores Custodios</h3>
          <button class="btn btn-primary" onclick="openModalProfesor()"><i class="fas fa-plus"></i> Nuevo Profesor</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <table>
            <thead><tr><th>#</th><th>Nombre</th><th>Documento</th><th>Departamento</th><th>Email</th><th>Salas</th><th>Acciones</th></tr></thead>
            <tbody id="profesores-body"></tbody>
          </table>
        </div>
      </section>

      <!-- NOVEDADES PAGE -->
      <section id="page-novedades" class="page">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Historial de Novedades</h3>
          <button class="btn btn-primary" onclick="openModalNovedad()"><i class="fas fa-plus"></i> Registrar Novedad</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table>
              <thead><tr><th>Fecha</th><th>Dispositivo</th><th>Tipo Novedad</th><th>Descripción</th><th>Acta</th><th>Usuario</th></tr></thead>
              <tbody id="novedades-body"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- ACTAS PAGE -->
      <section id="page-actas" class="page">
        <div style="margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Registro de Actas</h3>
          <p style="color:#64748b;font-size:14px;">Documentación formal obligatoria de cada novedad crítica</p>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <table>
            <thead><tr><th>N° Acta</th><th>Dispositivo</th><th>Tipo Novedad</th><th>Fecha Emisión</th><th>Firmantes</th><th>Observaciones</th></tr></thead>
            <tbody id="actas-body"></tbody>
          </table>
        </div>
      </section>

      <!-- GARANTÍAS PAGE -->
      <section id="page-garantias" class="page">
        <div style="margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Control de Garantías</h3>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <table>
            <thead><tr><th>Dispositivo</th><th>Proveedor</th><th>Vigencia</th><th>Estado</th><th>Días Restantes</th><th>Contacto</th></tr></thead>
            <tbody id="garantias-body"></tbody>
          </table>
        </div>
      </section>

      <!-- PRÉSTAMOS PAGE -->
      <section id="page-prestamos" class="page">
        <div style="display:flex;gap:8px;margin-bottom:16px;border-bottom:1px solid #e2e8f0;">
          <button class="tab-btn active" onclick="filterPrestamos('',this)">Todos</button>
          <button class="tab-btn" onclick="filterPrestamos('Activo',this)">Activos</button>
          <button class="tab-btn" onclick="filterPrestamos('Devuelto',this)">Devueltos</button>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
          <button class="btn btn-primary" onclick="openModalPrestamo()"><i class="fas fa-plus"></i> Nuevo Préstamo</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <table>
            <thead><tr><th>Fecha</th><th>Dispositivo</th><th>Estudiante</th><th>Profesor Autoriza</th><th>Vence</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody id="prestamos-body"></tbody>
          </table>
        </div>
      </section>

      <!-- REPORTES PAGE -->
      <section id="page-reportes" class="page">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-bottom:24px;">
          <div class="card" style="border:2px dashed #3b82f6;cursor:pointer;text-align:center;" onclick="loadInventarioCompleto()">
            <i class="fas fa-table" style="font-size:32px;color:#3b82f6;margin-bottom:8px;display:block;"></i>
            <strong style="color:#1e40af;">Inventario Completo</strong>
            <p style="color:#64748b;font-size:13px;margin-top:4px;">Reporte detallado de todos los dispositivos</p>
          </div>
          <div class="card" style="border:2px dashed #16a34a;cursor:pointer;text-align:center;" onclick="navigate('garantias')">
            <i class="fas fa-shield-alt" style="font-size:32px;color:#16a34a;margin-bottom:8px;display:block;"></i>
            <strong style="color:#166534;">Reporte de Garantías</strong>
            <p style="color:#64748b;font-size:13px;margin-top:4px;">Estado de garantías vigentes y vencidas</p>
          </div>
          <div class="card" style="border:2px dashed #d97706;cursor:pointer;text-align:center;" onclick="navigate('prestamos')">
            <i class="fas fa-handshake" style="font-size:32px;color:#d97706;margin-bottom:8px;display:block;"></i>
            <strong style="color:#92400e;">Préstamos Internos</strong>
            <p style="color:#64748b;font-size:13px;margin-top:4px;">Historial de préstamos a estudiantes</p>
          </div>
          <div class="card" style="border:2px dashed #7c3aed;cursor:pointer;text-align:center;" onclick="navigate('auditoria')">
            <i class="fas fa-search" style="font-size:32px;color:#7c3aed;margin-bottom:8px;display:block;"></i>
            <strong style="color:#5b21b6;">Log de Auditoría</strong>
            <p style="color:#64748b;font-size:13px;margin-top:4px;">Rastro completo de acciones del sistema</p>
          </div>
        </div>
        <div class="card" id="reporte-resultado" style="display:none;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h3 style="font-weight:700;color:#1e3a8a;" id="reporte-titulo">Inventario Completo</h3>
            <button class="btn btn-outline btn-sm" onclick="exportCSV()"><i class="fas fa-download"></i> Exportar CSV</button>
          </div>
          <div style="overflow-x:auto;"><table id="tabla-reporte"><thead id="reporte-head"></thead><tbody id="reporte-body"></tbody></table></div>
        </div>
      </section>

      <!-- AUDITORÍA PAGE -->
      <section id="page-auditoria" class="page">
        <div style="margin-bottom:20px;">
          <h3 style="font-weight:700;color:#1e3a8a;">Log de Auditoría</h3>
          <p style="color:#64748b;font-size:14px;">Registro inmutable de todas las acciones críticas del sistema</p>
        </div>
        <div class="card" style="padding:0;overflow:hidden;">
          <table>
            <thead><tr><th>Fecha/Hora</th><th>Usuario</th><th>Rol</th><th>Acción</th><th>Tabla</th><th>Registro ID</th><th>Detalle</th></tr></thead>
            <tbody id="auditoria-body"></tbody>
          </table>
        </div>
      </section>

      <!-- CATÁLOGOS PAGE -->
      <section id="page-catalogos" class="page">
        <div style="display:flex;gap:8px;margin-bottom:20px;border-bottom:1px solid #e2e8f0;flex-wrap:wrap;">
          <button class="tab-btn active" onclick="showCatalogo('tipos',this)">Tipos de Dispositivo</button>
          <button class="tab-btn" onclick="showCatalogo('propietarios',this)">Propietarios</button>
          <button class="tab-btn" onclick="showCatalogo('estados',this)">Estados</button>
          <button class="tab-btn" onclick="showCatalogo('roles',this)">Roles</button>
        </div>
        <div id="catalogo-content"></div>
      </section>

    </div><!-- /padding div -->
  </main>
</div>

<!-- MODALES -->
<!-- Modal Dispositivo -->
<div class="modal-overlay" id="modal-dispositivo">
  <div class="modal modal-lg">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;" id="modal-disp-title">Nuevo Dispositivo</h3>
      <button onclick="closeModal('modal-dispositivo')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <form id="form-dispositivo" onsubmit="saveDispositivo(event)">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
        <div class="form-group">
          <label>Código Patrimonial *</label>
          <input type="text" id="disp-codigo" placeholder="INV-2024-001" required>
        </div>
        <div class="form-group">
          <label>Número de Serie</label>
          <input type="text" id="disp-serie" placeholder="SN-XXXX-001">
        </div>
        <div class="form-group">
          <label>Tipo de Dispositivo *</label>
          <select id="disp-tipo" required></select>
        </div>
        <div class="form-group">
          <label>Propietario *</label>
          <select id="disp-propietario" required></select>
        </div>
        <div class="form-group">
          <label>Estado *</label>
          <select id="disp-estado" required></select>
        </div>
        <div class="form-group">
          <label>Sala Actual *</label>
          <select id="disp-sala" required></select>
        </div>
        <div class="form-group">
          <label>Marca</label>
          <input type="text" id="disp-marca" placeholder="HP, Dell, Samsung...">
        </div>
        <div class="form-group">
          <label>Modelo</label>
          <input type="text" id="disp-modelo" placeholder="ProBook 450 G9...">
        </div>
        <div class="form-group">
          <label>Fecha Adquisición</label>
          <input type="date" id="disp-fecha">
        </div>
        <div class="form-group">
          <label>Valor Adquisición (COP)</label>
          <input type="number" id="disp-valor" placeholder="3500000" step="1000">
        </div>
      </div>
      <input type="hidden" id="disp-id">
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
        <button type="button" class="btn btn-outline" onclick="closeModal('modal-dispositivo')">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Guardar Dispositivo</button>
      </div>
    </form>
  </div>
</div>

<!-- Modal Novedad -->
<div class="modal-overlay" id="modal-novedad">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;">Registrar Novedad</h3>
      <button onclick="closeModal('modal-novedad')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <form onsubmit="saveNovedad(event)">
      <div class="form-group">
        <label>Dispositivo *</label>
        <select id="nov-dispositivo" required></select>
      </div>
      <div class="form-group">
        <label>Tipo de Novedad *</label>
        <select id="nov-tipo" required onchange="checkNovedadTipo()"></select>
      </div>
      <div class="form-group" id="nov-sala-group" style="display:none;">
        <label>Nueva Sala (Movimiento)</label>
        <select id="nov-nueva-sala"></select>
      </div>
      <div class="form-group" id="nov-estado-group" style="display:none;">
        <label>Nuevo Estado</label>
        <select id="nov-nuevo-estado"></select>
      </div>
      <div class="form-group">
        <label>Descripción *</label>
        <textarea id="nov-descripcion" rows="3" placeholder="Describa detalladamente la novedad..." required></textarea>
      </div>
      <div style="padding:12px;background:#fffbeb;border-radius:8px;margin-bottom:16px;">
        <strong style="font-size:13px;color:#92400e;"><i class="fas fa-file-alt"></i> Datos del Acta (opcional pero recomendado)</strong>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px;">
          <div class="form-group" style="margin:0;">
            <label>N° Acta</label>
            <input type="text" id="nov-acta" placeholder="ACT-2024-001">
          </div>
          <div class="form-group" style="margin:0;">
            <label>Firmantes</label>
            <input type="text" id="nov-firmantes" placeholder="Rector, Tesorero...">
          </div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" class="btn btn-outline" onclick="closeModal('modal-novedad')">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Registrar</button>
      </div>
    </form>
  </div>
</div>

<!-- Modal Préstamo -->
<div class="modal-overlay" id="modal-prestamo">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;">Nuevo Préstamo Interno</h3>
      <button onclick="closeModal('modal-prestamo')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <form onsubmit="savePrestamo(event)">
      <div class="form-group">
        <label>Dispositivo *</label>
        <select id="pres-dispositivo" required></select>
      </div>
      <div class="form-group">
        <label>Profesor que Autoriza *</label>
        <select id="pres-profesor" required></select>
      </div>
      <div class="form-group">
        <label>Estudiante Solicitante *</label>
        <input type="text" id="pres-estudiante" placeholder="Nombre - Grado" required>
      </div>
      <div class="form-group">
        <label>Fecha Devolución Esperada *</label>
        <input type="date" id="pres-fecha-dev" required>
      </div>
      <div class="form-group">
        <label>Observaciones</label>
        <textarea id="pres-obs" rows="2" placeholder="Condición del equipo, motivo del préstamo..."></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" class="btn btn-outline" onclick="closeModal('modal-prestamo')">Cancelar</button>
        <button type="submit" class="btn btn-success"><i class="fas fa-handshake"></i> Registrar Préstamo</button>
      </div>
    </form>
  </div>
</div>

<!-- Modal Sala -->
<div class="modal-overlay" id="modal-sala">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;" id="modal-sala-title">Nueva Sala</h3>
      <button onclick="closeModal('modal-sala')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <form onsubmit="saveSala(event)">
      <div class="form-group"><label>Nombre de la Sala *</label><input type="text" id="sala-nombre" required placeholder="Sala de Informática 1"></div>
      <div class="form-group"><label>Ubicación Física</label><input type="text" id="sala-ubicacion" placeholder="Bloque A - Piso 1"></div>
      <div class="form-group"><label>Profesor Custodio *</label><select id="sala-profesor" required></select></div>
      <input type="hidden" id="sala-id">
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
        <button type="button" class="btn btn-outline" onclick="closeModal('modal-sala')">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Guardar</button>
      </div>
    </form>
  </div>
</div>

<!-- Modal Detalle Dispositivo -->
<div class="modal-overlay" id="modal-detalle">
  <div class="modal modal-lg">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;" id="detalle-title">Detalle del Dispositivo</h3>
      <button onclick="closeModal('modal-detalle')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <div id="detalle-content"></div>
  </div>
</div>

<!-- Modal Profesor -->
<div class="modal-overlay" id="modal-profesor">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h3 style="font-weight:700;color:#1e3a8a;">Nuevo Profesor</h3>
      <button onclick="closeModal('modal-profesor')" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748b;">✕</button>
    </div>
    <form onsubmit="saveProfesor(event)">
      <div class="form-group"><label>Nombre Completo *</label><input type="text" id="prof-nombre" required placeholder="Juan García Pérez"></div>
      <div class="form-group"><label>Email Institucional *</label><input type="email" id="prof-email" required placeholder="jgarcia@colegio.edu.co"></div>
      <div class="form-group"><label>Documento de Identidad *</label><input type="text" id="prof-doc" required placeholder="12345678"></div>
      <div class="form-group"><label>Departamento</label><input type="text" id="prof-dep" placeholder="Tecnología e Informática"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
        <button type="button" class="btn btn-outline" onclick="closeModal('modal-profesor')">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Guardar</button>
      </div>
    </form>
  </div>
</div>

<script>
// ================================
// STATE & CONFIG
// ================================
let currentUser = null;
let catalogData = { tipos: [], propietarios: [], estados: [], salas: [], profesores: [], tiposNovedad: [] };
let chartTipo = null, chartSala = null;
let inventarioData = [];

// ================================
// UTILS
// ================================
const $ = id => document.getElementById(id);
const fmt = (n) => n ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n) : '-';
const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

function toast(msg, type = 'success') {
  const tc = $('toast-container');
  const t = document.createElement('div');
  const icons = { success: 'fas fa-check-circle', error: 'fas fa-times-circle', info: 'fas fa-info-circle' };
  const colors = { success: '#16a34a', error: '#dc2626', info: '#3b82f6' };
  t.className = \`toast toast-\${type}\`;
  t.innerHTML = \`<i class="\${icons[type]}" style="color:\${colors[type]};font-size:18px;"></i><span style="font-size:14px;">\${msg}</span>\`;
  tc.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

function showLoading(id) { const el = $(id); if (el) el.innerHTML = '<tr><td colspan="20" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto;"></div></td></tr>'; }
function openModal(id) { $(id).classList.add('show'); }
function closeModal(id) { $(id).classList.remove('show'); }

function statusBadge(estado) {
  const map = { 'Activo': 'green', 'En Mantenimiento': 'yellow', 'Dado de Baja': 'red', 'En Préstamo': 'blue', 'En Reparación': 'yellow', 'Perdido': 'red', 'Devuelto': 'green', 'Vigente': 'green', 'Vencida': 'red', 'Sin garantía': 'gray' };
  return \`<span class="badge badge-\${map[estado] || 'gray'}">\${estado}</span>\`;
}

function toggleSidebar() {
  $('sidebar').classList.toggle('open');
}

// ================================
// AUTH
// ================================
async function login() {
  const email = $('login-email').value;
  const pass = $('login-pass').value;
  try {
    const res = await axios.post('/api/auth/login', { email, password: pass });
    currentUser = res.data.data;
    $('login-screen').style.display = 'none';
    $('main-app').style.display = 'flex';
    $('user-display').textContent = currentUser.nombre;
    $('role-display').textContent = currentUser.rol;
    $('sidebar-user-info').textContent = currentUser.rol;
    await loadCatalogs();
    navigate('dashboard');
    toast(\`Bienvenido/a, \${currentUser.nombre.split(' ')[0]}! 👋\`);
  } catch (e) {
    toast(e.response?.data?.error || 'Error de autenticación', 'error');
  }
}

function logout() {
  currentUser = null;
  $('login-screen').style.display = 'flex';
  $('main-app').style.display = 'none';
}

// ================================
// NAVIGATION
// ================================
function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  \$('page-' + page).classList.add('active');
  \$('nav-' + page)?.classList.add('active');
  const titles = { dashboard: 'Dashboard', dispositivos: 'Dispositivos', salas: 'Salas', profesores: 'Profesores', novedades: 'Novedades', actas: 'Actas', garantias: 'Garantías', prestamos: 'Préstamos Internos', reportes: 'Reportes', auditoria: 'Auditoría', catalogos: 'Catálogos' };
  $('page-title').textContent = titles[page] || page;
  const loaders = { dashboard: loadDashboard, dispositivos: loadDispositivos, salas: loadSalas, profesores: loadProfesores, novedades: loadNovedades, actas: loadActas, garantias: loadGarantias, prestamos: () => loadPrestamos(''), auditoria: loadAuditoria, catalogos: () => showCatalogo('tipos', document.querySelector('.tab-btn')) };
  if (loaders[page]) loaders[page]();
}

// ================================
// CATALOGS
// ================================
async function loadCatalogs() {
  const [tipos, propietarios, estados, salas, profesores, tiposNov] = await Promise.all([
    axios.get('/api/catalogos/tipos-dispositivo'),
    axios.get('/api/catalogos/propietarios'),
    axios.get('/api/catalogos/estados'),
    axios.get('/api/catalogos/salas'),
    axios.get('/api/catalogos/profesores'),
    axios.get('/api/catalogos/tipos-novedad'),
  ]);
  catalogData.tipos = tipos.data.data;
  catalogData.propietarios = propietarios.data.data;
  catalogData.estados = estados.data.data;
  catalogData.salas = salas.data.data;
  catalogData.profesores = profesores.data.data;
  catalogData.tiposNovedad = tiposNov.data.data;
  // Populate filters
  const se = $('filter-estado');
  se.innerHTML = '<option value="">Todos los estados</option>';
  catalogData.estados.forEach(e => se.innerHTML += \`<option value="\${e.id}">\${e.estado}</option>\`);
  const ss = $('filter-sala');
  ss.innerHTML = '<option value="">Todas las salas</option>';
  catalogData.salas.forEach(s => ss.innerHTML += \`<option value="\${s.id}">\${s.nombre_sala}</option>\`);
}

// ================================
// DASHBOARD
// ================================
async function loadDashboard() {
  try {
    const res = await axios.get('/api/reportes/dashboard');
    const d = res.data.data;
    const stats = [
      { label: 'Total Dispositivos', value: d.resumen.total_dispositivos, icon: 'fas fa-laptop', color: '#1e40af', bg: '#dbeafe' },
      { label: 'Activos', value: d.resumen.activos, icon: 'fas fa-check-circle', color: '#16a34a', bg: '#dcfce7' },
      { label: 'En Mantenimiento', value: d.resumen.en_mantenimiento, icon: 'fas fa-tools', color: '#d97706', bg: '#fef9c3' },
      { label: 'Dados de Baja', value: d.resumen.dados_de_baja, icon: 'fas fa-times-circle', color: '#dc2626', bg: '#fee2e2' },
      { label: 'Salas', value: d.resumen.total_salas, icon: 'fas fa-door-open', color: '#7c3aed', bg: '#ede9fe' },
      { label: 'Profesores', value: d.resumen.total_profesores, icon: 'fas fa-chalkboard-teacher', color: '#0891b2', bg: '#cffafe' },
      { label: 'Préstamos Activos', value: d.resumen.prestamos_activos, icon: 'fas fa-handshake', color: '#be185d', bg: '#fce7f3' },
      { label: 'Valor Inventario', value: fmt(d.resumen.valor_total_inventario), icon: 'fas fa-dollar-sign', color: '#065f46', bg: '#d1fae5', isText: true },
    ];
    $('stats-grid').innerHTML = stats.map(s => \`
      <div class="stat-card" style="border-left-color:\${s.color};">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div>
            <div style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">\${s.label}</div>
            <div style="font-size:\${s.isText ? '20px' : '32px'};font-weight:700;color:\${s.color};margin-top:4px;">\${s.value}</div>
          </div>
          <div style="background:\${s.bg};padding:10px;border-radius:10px;">
            <i class="\${s.icon}" style="color:\${s.color};font-size:20px;"></i>
          </div>
        </div>
      </div>\`).join('');

    // Charts
    const tipoLabels = d.por_tipo.map(t => t.nombre_tipo);
    const tipoCounts = d.por_tipo.map(t => t.cantidad);
    const colors = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#84cc16','#f97316'];
    if (chartTipo) chartTipo.destroy();
    chartTipo = new Chart($('chart-tipo'), { type: 'doughnut', data: { labels: tipoLabels, datasets: [{ data: tipoCounts, backgroundColor: colors, borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 11 }, boxWidth: 14 } } } } });
    const salaLabels = d.por_sala.map(s => s.nombre_sala);
    const salaCounts = d.por_sala.map(s => s.cantidad);
    if (chartSala) chartSala.destroy();
    chartSala = new Chart($('chart-sala'), { type: 'bar', data: { labels: salaLabels, datasets: [{ label: 'Dispositivos', data: salaCounts, backgroundColor: '#3b82f6', borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } }, x: { ticks: { font: { size: 11 } } } } } });
    
    // Novedades recientes
    const nl = $('novedades-recientes-list');
    if (d.novedades_recientes.length === 0) { nl.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>Sin novedades recientes</p></div>'; }
    else {
      nl.innerHTML = d.novedades_recientes.map(n => \`
        <div style="display:flex;align-items:start;gap:10px;padding:10px 0;border-bottom:1px solid #f1f5f9;">
          <div style="background:#dbeafe;padding:6px;border-radius:8px;min-width:32px;text-align:center;"><i class="fas fa-bell" style="color:#1e40af;font-size:12px;"></i></div>
          <div style="flex:1;">
            <div style="font-size:13px;font-weight:600;color:#1e293b;">\${n.tipo_novedad}</div>
            <div style="font-size:12px;color:#64748b;">\${n.codigo_patrimonial} \${n.marca ? '· ' + n.marca : ''} — \${n.descripcion?.substring(0,60) || ''}...</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">\${fmtDateTime(n.fecha_novedad)}</div>
          </div>
        </div>\`).join('');
    }
    
    // Garantías por vencer
    const gl = $('garantias-vencer-list');
    if (d.garantias_por_vencer.length === 0) { gl.innerHTML = '<div style="text-align:center;padding:20px;color:#9ca3af;"><i class="fas fa-check-circle" style="font-size:32px;color:#16a34a;margin-bottom:8px;display:block;"></i><p>No hay garantías por vencer pronto</p></div>'; }
    else {
      gl.innerHTML = d.garantias_por_vencer.map(g => {
        const dias = Math.ceil((new Date(g.fecha_fin) - new Date()) / 86400000);
        return \`<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f1f5f9;">
          <div>
            <div style="font-size:13px;font-weight:600;">\${g.codigo_patrimonial} - \${g.marca} \${g.modelo}</div>
            <div style="font-size:12px;color:#64748b;">\${g.proveedor} · Vence: \${fmtDate(g.fecha_fin)}</div>
          </div>
          <span class="badge \${dias <= 30 ? 'badge-red' : 'badge-yellow'}">\${dias}d</span>
        </div>\`;
      }).join('');
    }
  } catch (e) { toast('Error cargando dashboard: ' + (e.response?.data?.error || e.message), 'error'); }
}

// ================================
// DISPOSITIVOS
// ================================
async function loadDispositivos() {
  showLoading('dispositivos-body');
  try {
    const search = $('search-dispositivos').value;
    const estado = $('filter-estado').value;
    const sala = $('filter-sala').value;
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (estado) params.set('estado', estado);
    if (sala) params.set('sala', sala);
    const res = await axios.get('/api/dispositivos?' + params);
    const items = res.data.data;
    inventarioData = items;
    $('dispositivos-body').innerHTML = items.length === 0
      ? '<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><br>No se encontraron dispositivos</td></tr>'
      : items.map(d => \`
        <tr>
          <td><span style="font-family:monospace;font-weight:600;color:#1e40af;">\${d.codigo_patrimonial}</span></td>
          <td><span style="font-size:12px;">\${d.nombre_tipo || '-'}</span></td>
          <td><strong>\${d.marca || ''}</strong> \${d.modelo || ''}</td>
          <td>\${statusBadge(d.estado_nombre)}</td>
          <td>\${d.nombre_sala || '-'}</td>
          <td style="font-size:12px;">\${d.profesor_nombre || '-'}</td>
          <td style="font-size:13px;">\${d.valor_adquisicion ? fmt(d.valor_adquisicion) : '-'}</td>
          <td>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-outline btn-sm" onclick="verDetalle(\${d.id})" title="Ver detalle"><i class="fas fa-eye"></i></button>
              <button class="btn btn-primary btn-sm" onclick="editDispositivo(\${d.id})" title="Editar"><i class="fas fa-edit"></i></button>
              <button class="btn btn-danger btn-sm" onclick="darBaja(\${d.id}, '\${d.codigo_patrimonial}')" title="Dar de baja"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>\`).join('');
  } catch (e) { toast('Error cargando dispositivos', 'error'); }
}

function openModalDispositivo(device) {
  $('disp-id').value = '';
  $('form-dispositivo').reset();
  $('modal-disp-title').textContent = 'Nuevo Dispositivo';
  const sel = (id, data, valField, txtField) => { $(id).innerHTML = data.map(i => \`<option value="\${i[valField]}">\${i[txtField]}</option>\`).join(''); };
  sel('disp-tipo', catalogData.tipos, 'id', 'nombre_tipo');
  sel('disp-propietario', catalogData.propietarios, 'id', 'nombre_propietario');
  sel('disp-estado', catalogData.estados, 'id', 'estado');
  sel('disp-sala', catalogData.salas, 'id', 'nombre_sala');
  if (device) {
    $('modal-disp-title').textContent = 'Editar Dispositivo';
    $('disp-id').value = device.id;
    $('disp-codigo').value = device.codigo_patrimonial; $('disp-codigo').readOnly = true;
    $('disp-serie').value = device.numero_serie || '';
    $('disp-tipo').value = device.tipo_id;
    $('disp-propietario').value = device.propietario_id;
    $('disp-estado').value = device.estado_id;
    $('disp-sala').value = device.sala_actual_id;
    $('disp-marca').value = device.marca || '';
    $('disp-modelo').value = device.modelo || '';
    $('disp-fecha').value = device.fecha_adquisicion || '';
    $('disp-valor').value = device.valor_adquisicion || '';
  } else { $('disp-codigo').readOnly = false; }
  openModal('modal-dispositivo');
}

async function editDispositivo(id) {
  try {
    const res = await axios.get('/api/dispositivos/' + id);
    openModalDispositivo(res.data.data);
  } catch (e) { toast('Error cargando dispositivo', 'error'); }
}

async function saveDispositivo(e) {
  e.preventDefault();
  const id = $('disp-id').value;
  const body = {
    codigo_patrimonial: $('disp-codigo').value, numero_serie: $('disp-serie').value,
    tipo_id: $('disp-tipo').value, propietario_id: $('disp-propietario').value,
    estado_id: $('disp-estado').value, sala_actual_id: $('disp-sala').value,
    marca: $('disp-marca').value, modelo: $('disp-modelo').value,
    fecha_adquisicion: $('disp-fecha').value, valor_adquisicion: $('disp-valor').value || null,
  };
  try {
    if (id) { await axios.put('/api/dispositivos/' + id, body); toast('Dispositivo actualizado correctamente'); }
    else { await axios.post('/api/dispositivos', body); toast('Dispositivo registrado exitosamente'); }
    closeModal('modal-dispositivo');
    loadDispositivos();
    await loadCatalogs();
  } catch (e) { toast(e.response?.data?.error || 'Error guardando dispositivo', 'error'); }
}

async function darBaja(id, codigo) {
  if (!confirm(\`¿Confirma la baja del dispositivo \${codigo}? Esta acción generará una novedad de baja.\`)) return;
  try {
    await axios.delete('/api/dispositivos/' + id);
    toast('Dispositivo dado de baja correctamente');
    loadDispositivos();
  } catch (e) { toast('Error al dar de baja', 'error'); }
}

async function verDetalle(id) {
  try {
    const res = await axios.get('/api/dispositivos/' + id);
    const d = res.data.data;
    $('detalle-title').textContent = \`\${d.codigo_patrimonial} — \${d.marca || ''} \${d.modelo || ''}\`;
    $('detalle-content').innerHTML = \`
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
        <div><span style="font-size:12px;color:#64748b;">TIPO</span><div style="font-weight:600;">\${d.nombre_tipo || '-'}</div></div>
        <div><span style="font-size:12px;color:#64748b;">ESTADO</span><div>\${statusBadge(d.estado_nombre)}</div></div>
        <div><span style="font-size:12px;color:#64748b;">N° SERIE</span><div style="font-family:monospace;">\${d.numero_serie || '-'}</div></div>
        <div><span style="font-size:12px;color:#64748b;">PROPIETARIO</span><div>\${d.nombre_propietario || '-'}</div></div>
        <div><span style="font-size:12px;color:#64748b;">SALA ACTUAL</span><div>\${d.nombre_sala || '-'}</div></div>
        <div><span style="font-size:12px;color:#64748b;">CUSTODIO</span><div>\${d.profesor_nombre || '-'}</div></div>
        <div><span style="font-size:12px;color:#64748b;">FECHA ADQUISICIÓN</span><div>\${fmtDate(d.fecha_adquisicion)}</div></div>
        <div><span style="font-size:12px;color:#64748b;">VALOR ADQUISICIÓN</span><div style="font-weight:700;color:#1e40af;">\${d.valor_adquisicion ? fmt(d.valor_adquisicion) : '-'}</div></div>
      </div>
      <div style="margin-bottom:16px;">
        <h4 style="font-weight:700;color:#1e3a8a;margin-bottom:10px;"><i class="fas fa-history"></i> Historial de Novedades (\${d.novedades.length})</h4>
        \${d.novedades.length === 0 ? '<p style="color:#9ca3af;font-size:14px;">Sin novedades registradas</p>' : d.novedades.slice(0,5).map(n => \`
          <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9;">
            <span class="badge badge-blue" style="font-size:11px;white-space:nowrap;">\${n.tipo_novedad}</span>
            <div>
              <div style="font-size:13px;">\${n.descripcion || '-'}</div>
              <div style="font-size:11px;color:#94a3b8;">\${fmtDateTime(n.fecha_novedad)} · \${n.usuario_nombre}</div>
            </div>
          </div>\`).join('')}
      </div>
      \${d.garantias.length > 0 ? \`
      <div>
        <h4 style="font-weight:700;color:#1e3a8a;margin-bottom:10px;"><i class="fas fa-shield-alt"></i> Garantías</h4>
        \${d.garantias.map(g => \`
          <div style="padding:8px;background:#f8fafc;border-radius:8px;margin-bottom:8px;">
            <div style="font-weight:600;">\${g.proveedor}</div>
            <div style="font-size:13px;color:#64748b;">\${fmtDate(g.fecha_inicio)} — \${fmtDate(g.fecha_fin)} · \${g.contacto_soporte}</div>
          </div>\`).join('')}
      </div>\` : ''}
    \`;
    openModal('modal-detalle');
  } catch (e) { toast('Error cargando detalle', 'error'); }
}

// ================================
// SALAS
// ================================
async function loadSalas() {
  try {
    const res = await axios.get('/api/catalogos/salas');
    const salas = res.data.data;
    $('salas-grid').innerHTML = salas.length === 0
      ? '<div class="empty-state"><i class="fas fa-door-closed"></i><p>No hay salas registradas</p></div>'
      : salas.map(s => \`
        <div class="card" style="position:relative;">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
            <div>
              <h3 style="font-weight:700;font-size:16px;color:#1e3a8a;">\${s.nombre_sala}</h3>
              <p style="color:#64748b;font-size:13px;margin-top:2px;"><i class="fas fa-map-marker-alt"></i> \${s.ubicacion_fisica || 'Sin ubicación'}</p>
            </div>
            <div style="background:#dbeafe;padding:8px 12px;border-radius:10px;text-align:center;">
              <div style="font-size:24px;font-weight:700;color:#1e40af;">\${s.total_dispositivos || 0}</div>
              <div style="font-size:11px;color:#64748b;">dispositivos</div>
            </div>
          </div>
          <div style="padding:10px;background:#f8fafc;border-radius:8px;display:flex;align-items:center;gap:8px;">
            <i class="fas fa-chalkboard-teacher" style="color:#7c3aed;"></i>
            <div>
              <div style="font-size:12px;color:#64748b;">Profesor Custodio</div>
              <div style="font-size:13px;font-weight:600;">\${s.profesor_nombre || 'Sin asignar'}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;margin-top:12px;">
            <button class="btn btn-primary btn-sm" onclick="editSala(\${s.id})"><i class="fas fa-edit"></i> Editar</button>
            <button class="btn btn-outline btn-sm" onclick="filterByRoom(\${s.id})"><i class="fas fa-eye"></i> Ver dispositivos</button>
          </div>
        </div>\`).join('');
  } catch (e) { toast('Error cargando salas', 'error'); }
}

function filterByRoom(id) { navigate('dispositivos'); setTimeout(() => { $('filter-sala').value = id; loadDispositivos(); }, 100); }

function openModalSala(sala) {
  $('sala-id').value = '';
  $('form-sala')?.reset();
  $('modal-sala-title').textContent = 'Nueva Sala';
  $('sala-profesor').innerHTML = catalogData.profesores.map(p => \`<option value="\${p.id}">\${p.nombre_completo}</option>\`).join('');
  if (sala) {
    $('modal-sala-title').textContent = 'Editar Sala';
    $('sala-id').value = sala.id;
    $('sala-nombre').value = sala.nombre_sala;
    $('sala-ubicacion').value = sala.ubicacion_fisica || '';
    $('sala-profesor').value = sala.profesor_custodio_id;
  }
  openModal('modal-sala');
}

async function editSala(id) {
  const res = await axios.get('/api/catalogos/salas');
  const sala = res.data.data.find(s => s.id === id);
  if (sala) openModalSala(sala);
}

async function saveSala(e) {
  e.preventDefault();
  const id = $('sala-id').value;
  const body = { nombre_sala: $('sala-nombre').value, ubicacion_fisica: $('sala-ubicacion').value, profesor_custodio_id: $('sala-profesor').value };
  try {
    if (id) await axios.put('/api/catalogos/salas/' + id, body);
    else await axios.post('/api/catalogos/salas', body);
    toast('Sala guardada correctamente');
    closeModal('modal-sala');
    loadSalas();
    await loadCatalogs();
  } catch (e) { toast('Error guardando sala', 'error'); }
}

// ================================
// PROFESORES
// ================================
async function loadProfesores() {
  try {
    const res = await axios.get('/api/catalogos/profesores');
    $('profesores-body').innerHTML = res.data.data.map((p, i) => \`
      <tr>
        <td>\${i + 1}</td>
        <td><strong>\${p.nombre_completo}</strong></td>
        <td style="font-family:monospace;">\${p.documento_identidad}</td>
        <td>\${p.departamento || '-'}</td>
        <td style="font-size:13px;">\${p.email}</td>
        <td><span class="badge badge-blue">\${p.salas_a_cargo} sala(s)</span></td>
        <td><span class="badge badge-green" style="font-size:11px;">\${p.nombre_rol || 'Profesor'}</span></td>
      </tr>\`).join('');
  } catch (e) { toast('Error cargando profesores', 'error'); }
}

function openModalProfesor() { openModal('modal-profesor'); }

async function saveProfesor(e) {
  e.preventDefault();
  try {
    await axios.post('/api/catalogos/profesores', { nombre_completo: $('prof-nombre').value, email: $('prof-email').value, documento_identidad: $('prof-doc').value, departamento: $('prof-dep').value });
    toast('Profesor registrado correctamente');
    closeModal('modal-profesor');
    loadProfesores();
    await loadCatalogs();
  } catch (e) { toast('Error: ' + (e.response?.data?.error || e.message), 'error'); }
}

// ================================
// NOVEDADES
// ================================
async function loadNovedades() {
  showLoading('novedades-body');
  try {
    const res = await axios.get('/api/novedades?limit=100');
    $('novedades-body').innerHTML = res.data.data.map(n => \`
      <tr>
        <td style="font-size:12px;">\${fmtDateTime(n.fecha_novedad)}</td>
        <td><span style="font-family:monospace;font-size:13px;color:#1e40af;">\${n.codigo_patrimonial || '-'}</span><br><span style="font-size:11px;color:#64748b;">\${n.marca || ''}</span></td>
        <td><span class="badge badge-blue" style="font-size:11px;">\${n.tipo_novedad || '-'}</span></td>
        <td style="font-size:13px;max-width:250px;">\${n.descripcion || '-'}</td>
        <td>\${n.acta_id ? \`<span class="badge badge-green" style="font-size:11px;" title="Firmantes: \${n.firmantes||''}"><i class="fas fa-file-alt"></i> \${n.numero_acta}</span>\` : '<span class="badge badge-gray" style="font-size:11px;">Sin acta</span>'}</td>
        <td style="font-size:12px;">\${n.usuario_nombre || '-'}</td>
      </tr>\`).join('');
  } catch (e) { toast('Error cargando novedades', 'error'); }
}

function openModalNovedad() {
  $('nov-dispositivo').innerHTML = catalogData.salas.length > 0
    ? '<option value="">-- Seleccione --</option>'
    : '';
  // Load from API for full list
  axios.get('/api/dispositivos?limit=500').then(res => {
    $('nov-dispositivo').innerHTML = res.data.data.map(d => \`<option value="\${d.id}">\${d.codigo_patrimonial} — \${d.marca||''} \${d.modelo||''}</option>\`).join('');
  });
  $('nov-tipo').innerHTML = catalogData.tiposNovedad.map(t => \`<option value="\${t.id}">\${t.tipo_novedad}</option>\`).join('');
  $('nov-nueva-sala').innerHTML = catalogData.salas.map(s => \`<option value="\${s.id}">\${s.nombre_sala}</option>\`).join('');
  $('nov-nuevo-estado').innerHTML = catalogData.estados.map(e => \`<option value="\${e.id}">\${e.estado}</option>\`).join('');
  openModal('modal-novedad');
}

function checkNovedadTipo() {
  const tipo = $('nov-tipo');
  const selected = tipo.options[tipo.selectedIndex].text;
  $('nov-sala-group').style.display = selected.includes('Movimiento') ? 'block' : 'none';
  $('nov-estado-group').style.display = (selected.includes('Mantenimiento') || selected.includes('Baja') || selected.includes('Reparación')) ? 'block' : 'none';
}

async function saveNovedad(e) {
  e.preventDefault();
  try {
    const tipo = $('nov-tipo');
    const tipoText = tipo.options[tipo.selectedIndex].text;
    const body = {
      dispositivo_id: $('nov-dispositivo').value, tipo_novedad_id: $('nov-tipo').value,
      descripcion: $('nov-descripcion').value, numero_acta: $('nov-acta').value || null,
      firmantes: $('nov-firmantes').value || null,
      nueva_sala_id: tipoText.includes('Movimiento') ? $('nov-nueva-sala').value : null,
      nuevo_estado_id: $('nov-estado-group').style.display !== 'none' ? $('nov-nuevo-estado').value : null,
    };
    await axios.post('/api/novedades', body);
    toast('Novedad registrada exitosamente');
    closeModal('modal-novedad');
    loadNovedades();
  } catch (e) { toast('Error: ' + (e.response?.data?.error || e.message), 'error'); }
}

// ================================
// ACTAS
// ================================
async function loadActas() {
  try {
    const res = await axios.get('/api/novedades/actas');
    $('actas-body').innerHTML = res.data.data.length === 0
      ? '<tr><td colspan="6" class="empty-state"><i class="fas fa-file-alt"></i><br>No hay actas registradas</td></tr>'
      : res.data.data.map(a => \`
        <tr>
          <td><strong style="color:#1e40af;">\${a.numero_acta}</strong></td>
          <td>\${a.codigo_patrimonial || '-'} \${a.marca||''} \${a.modelo||''}</td>
          <td><span class="badge badge-blue" style="font-size:11px;">\${a.tipo_novedad || '-'}</span></td>
          <td>\${fmtDate(a.fecha_emision)}</td>
          <td style="font-size:13px;">\${a.firmantes || '-'}</td>
          <td style="font-size:13px;">\${a.observaciones || a.novedad_desc?.substring(0,60) || '-'}</td>
        </tr>\`).join('');
  } catch (e) { toast('Error cargando actas', 'error'); }
}

// ================================
// GARANTÍAS
// ================================
async function loadGarantias() {
  try {
    const res = await axios.get('/api/reportes/garantias');
    $('garantias-body').innerHTML = res.data.data.length === 0
      ? '<tr><td colspan="6" class="empty-state">Sin garantías registradas</td></tr>'
      : res.data.data.map(g => {
          const diasClass = g.dias_restantes <= 0 ? 'garantia-vencida' : g.dias_restantes <= 90 ? 'garantia-vence' : '';
          return \`<tr class="\${diasClass}">
            <td><strong>\${g.codigo_patrimonial}</strong><br><span style="font-size:12px;color:#64748b;">\${g.marca} \${g.modelo} · \${g.nombre_tipo}</span></td>
            <td>\${g.proveedor || '-'}</td>
            <td style="font-size:13px;">\${fmtDate(g.fecha_inicio)} → \${fmtDate(g.fecha_fin)}</td>
            <td>\${statusBadge(g.estado_garantia)}</td>
            <td><span class="badge \${g.dias_restantes <= 0 ? 'badge-red' : g.dias_restantes <= 90 ? 'badge-yellow' : 'badge-green'}">\${g.dias_restantes <= 0 ? 'Vencida' : g.dias_restantes + ' días'}</span></td>
            <td style="font-size:12px;">\${g.contacto_soporte || '-'}</td>
          </tr>\`;
        }).join('');
  } catch (e) { toast('Error cargando garantías', 'error'); }
}

// ================================
// PRÉSTAMOS
// ================================
let currentPrestamosFilter = '';
function filterPrestamos(estado, btn) {
  currentPrestamosFilter = estado;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  loadPrestamos(estado);
}

async function loadPrestamos(estado) {
  showLoading('prestamos-body');
  try {
    const params = estado ? \`?estado=\${estado}\` : '';
    const res = await axios.get('/api/prestamos' + params);
    $('prestamos-body').innerHTML = res.data.data.length === 0
      ? '<tr><td colspan="7" class="empty-state"><i class="fas fa-inbox"></i><br>Sin préstamos</td></tr>'
      : res.data.data.map(p => {
          const vencido = p.estado === 'Activo' && new Date(p.fecha_devolucion_esperada) < new Date();
          return \`<tr \${vencido ? 'style="background:#fee2e2;"' : ''}>
            <td style="font-size:12px;">\${fmtDateTime(p.fecha_prestamo)}</td>
            <td><strong>\${p.codigo_patrimonial}</strong><br><span style="font-size:12px;color:#64748b;">\${p.marca||''} \${p.modelo||''}</span></td>
            <td>\${p.estudiante_solicitante}</td>
            <td style="font-size:13px;">\${p.profesor_nombre || '-'}</td>
            <td>\${fmtDate(p.fecha_devolucion_esperada)} \${vencido ? '<span class="badge badge-red" style="font-size:10px;">VENCIDO</span>' : ''}</td>
            <td>\${statusBadge(p.estado)}</td>
            <td>\${p.estado === 'Activo' ? \`<button class="btn btn-success btn-sm" onclick="devolverPrestamo(\${p.id})"><i class="fas fa-undo"></i> Devolver</button>\` : \`<span style="font-size:12px;color:#64748b;">\${fmtDate(p.fecha_devolucion_real)}</span>\`}</td>
          </tr>\`;
        }).join('');
  } catch (e) { toast('Error cargando préstamos', 'error'); }
}

async function devolverPrestamo(id) {
  if (!confirm('¿Confirmar la devolución del dispositivo?')) return;
  try {
    await axios.put(\`/api/prestamos/\${id}/devolver\`, {});
    toast('Devolución registrada correctamente');
    loadPrestamos(currentPrestamosFilter);
  } catch (e) { toast('Error registrando devolución', 'error'); }
}

function openModalPrestamo() {
  axios.get('/api/dispositivos').then(res => {
    $('pres-dispositivo').innerHTML = res.data.data.filter(d => d.estado_nombre === 'Activo').map(d => \`<option value="\${d.id}">\${d.codigo_patrimonial} — \${d.marca||''} \${d.modelo||''} (\${d.nombre_sala})</option>\`).join('');
  });
  $('pres-profesor').innerHTML = catalogData.profesores.map(p => \`<option value="\${p.id}">\${p.nombre_completo}</option>\`).join('');
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  $('pres-fecha-dev').value = tomorrow.toISOString().split('T')[0];
  openModal('modal-prestamo');
}

async function savePrestamo(e) {
  e.preventDefault();
  try {
    await axios.post('/api/prestamos', { dispositivo_id: $('pres-dispositivo').value, profesor_autoriza_id: $('pres-profesor').value, estudiante_solicitante: $('pres-estudiante').value, fecha_devolucion_esperada: $('pres-fecha-dev').value, observaciones: $('pres-obs').value });
    toast('Préstamo registrado exitosamente');
    closeModal('modal-prestamo');
    loadPrestamos('');
  } catch (e) { toast('Error: ' + (e.response?.data?.error || e.message), 'error'); }
}

// ================================
// AUDITORÍA
// ================================
async function loadAuditoria() {
  try {
    const res = await axios.get('/api/reportes/auditoria?limit=200');
    const actionColors = { 'ALTA_DISPOSITIVO': 'green', 'BAJA_DISPOSITIVO': 'red', 'EDITAR_DISPOSITIVO': 'blue', 'REGISTRAR_NOVEDAD': 'blue', 'PRESTAMO_CREADO': 'yellow', 'PRESTAMO_DEVUELTO': 'green', 'SISTEMA_INICIADO': 'gray' };
    $('auditoria-body').innerHTML = res.data.data.map(l => \`
      <tr>
        <td style="font-size:12px;white-space:nowrap;">\${fmtDateTime(l.fecha_accion)}</td>
        <td style="font-size:13px;">\${l.usuario_nombre || 'Sistema'}</td>
        <td><span class="badge badge-gray" style="font-size:11px;">\${l.nombre_rol || '-'}</span></td>
        <td><span class="badge badge-\${actionColors[l.accion] || 'blue'}" style="font-size:11px;">\${l.accion}</span></td>
        <td style="font-size:12px;font-family:monospace;">\${l.tabla_afectada || '-'}</td>
        <td style="font-size:13px;">\${l.registro_id || '-'}</td>
        <td style="font-size:12px;">\${l.detalle || '-'}</td>
      </tr>\`).join('');
  } catch (e) { toast('Error cargando auditoría', 'error'); }
}

// ================================
// REPORTES
// ================================
async function loadInventarioCompleto() {
  try {
    const res = await axios.get('/api/reportes/inventario-completo');
    const data = res.data.data;
    inventarioData = data;
    $('reporte-resultado').style.display = 'block';
    $('reporte-titulo').textContent = \`Inventario Completo (\${data.length} dispositivos)\`;
    $('reporte-head').innerHTML = '<tr><th>Código</th><th>Tipo</th><th>Marca</th><th>Modelo</th><th>Estado</th><th>Sala</th><th>Custodio</th><th>F. Adquisición</th><th>Valor</th><th>Garantía</th></tr>';
    $('reporte-body').innerHTML = data.map(d => \`
      <tr>
        <td style="font-family:monospace;font-size:12px;">\${d.codigo_patrimonial}</td>
        <td style="font-size:12px;">\${d.nombre_tipo || '-'}</td>
        <td>\${d.marca || '-'}</td>
        <td>\${d.modelo || '-'}</td>
        <td>\${statusBadge(d.estado_nombre)}</td>
        <td style="font-size:12px;">\${d.nombre_sala || '-'}</td>
        <td style="font-size:12px;">\${d.profesor_custodio || '-'}</td>
        <td style="font-size:12px;">\${fmtDate(d.fecha_adquisicion)}</td>
        <td style="font-size:12px;">\${d.valor_adquisicion ? fmt(d.valor_adquisicion) : '-'}</td>
        <td>\${statusBadge(d.estado_garantia)}</td>
      </tr>\`).join('');
  } catch (e) { toast('Error cargando reporte', 'error'); }
}

function exportCSV() {
  if (!inventarioData.length) return;
  const headers = Object.keys(inventarioData[0]).join(',');
  const rows = inventarioData.map(r => Object.values(r).map(v => \`"\${v ?? ''}"\`).join(','));
  const csv = [headers, ...rows].join('\\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'inventario.csv'; a.click();
  toast('CSV exportado correctamente');
}

// ================================
// CATÁLOGOS
// ================================
async function showCatalogo(tipo, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  let html = '';
  if (tipo === 'tipos') {
    const res = await axios.get('/api/catalogos/tipos-dispositivo');
    html = \`
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">
        <button class="btn btn-primary btn-sm" onclick="addTipo()"><i class="fas fa-plus"></i> Agregar Tipo</button>
      </div>
      <div class="card" style="padding:0;overflow:hidden;">
        <table>
          <thead><tr><th>#</th><th>Nombre Tipo</th><th>Vida Útil (meses)</th><th>Vida Útil (años)</th><th>Acciones</th></tr></thead>
          <tbody>\${res.data.data.map(t => \`
            <tr><td>\${t.id}</td><td><strong>\${t.nombre_tipo}</strong></td><td>\${t.vida_util_meses} meses</td><td>\${(t.vida_util_meses/12).toFixed(1)} años</td>
              <td><button class="btn btn-danger btn-sm" onclick="deleteTipo(\${t.id})"><i class="fas fa-trash"></i></button></td></tr>\`).join('')}
          </tbody>
        </table>
      </div>\`;
  } else if (tipo === 'propietarios') {
    const res = await axios.get('/api/catalogos/propietarios');
    html = \`
      <div class="card" style="padding:0;overflow:hidden;">
        <table>
          <thead><tr><th>#</th><th>Propietario</th><th>NIT</th></tr></thead>
          <tbody>\${res.data.data.map(p => \`<tr><td>\${p.id}</td><td><strong>\${p.nombre_propietario}</strong></td><td>\${p.nit || '-'}</td></tr>\`).join('')}</tbody>
        </table>
      </div>\`;
  } else if (tipo === 'estados') {
    const res = await axios.get('/api/catalogos/estados');
    html = \`
      <div class="card" style="padding:0;overflow:hidden;">
        <table>
          <thead><tr><th>#</th><th>Estado</th><th>Indicador</th></tr></thead>
          <tbody>\${res.data.data.map(e => \`<tr><td>\${e.id}</td><td><strong>\${e.estado}</strong></td><td>\${statusBadge(e.estado)}</td></tr>\`).join('')}</tbody>
        </table>
      </div>\`;
  } else if (tipo === 'roles') {
    const res = await axios.get('/api/catalogos/roles');
    html = \`
      <div class="card" style="padding:0;overflow:hidden;">
        <table>
          <thead><tr><th>#</th><th>Rol</th><th>Descripción</th></tr></thead>
          <tbody>\${res.data.data.map(r => \`<tr><td>\${r.id}</td><td><strong>\${r.nombre_rol}</strong></td><td>\${r.descripcion || '-'}</td></tr>\`).join('')}</tbody>
        </table>
      </div>\`;
  }
  $('catalogo-content').innerHTML = html;
}

async function addTipo() {
  const nombre = prompt('Nombre del tipo de dispositivo:');
  if (!nombre) return;
  const meses = prompt('Vida útil en meses (ej: 60):', '60');
  try {
    await axios.post('/api/catalogos/tipos-dispositivo', { nombre_tipo: nombre, vida_util_meses: parseInt(meses) || 60 });
    toast('Tipo agregado correctamente');
    showCatalogo('tipos', null);
    await loadCatalogs();
  } catch (e) { toast('Error: ' + (e.response?.data?.error || e.message), 'error'); }
}

async function deleteTipo(id) {
  if (!confirm('¿Eliminar este tipo de dispositivo?')) return;
  try {
    await axios.delete('/api/catalogos/tipos-dispositivo/' + id);
    toast('Tipo eliminado');
    showCatalogo('tipos', null);
  } catch (e) { toast('No se puede eliminar: está en uso', 'error'); }
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) closeModal(this.id);
  });
});

// Enter key login
$('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') login(); });
</script>

</body>
</html>`
}

export default app
