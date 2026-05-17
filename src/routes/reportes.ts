import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const reportes = new Hono<{ Bindings: Bindings }>()

// GET /api/reportes/dashboard - Estadísticas generales
reportes.get('/dashboard', async (c) => {
  try {
    const [totalDisp, dispActivos, dispMantenimiento, dispBaja, totalSalas, totalProfesores, prestamosActivos, novedadesRecientes] = await Promise.all([
      c.env.DB.prepare('SELECT COUNT(*) as total FROM dispositivos').first(),
      c.env.DB.prepare("SELECT COUNT(*) as total FROM dispositivos WHERE estado_id = (SELECT id FROM estados_dispositivo WHERE estado='Activo')").first(),
      c.env.DB.prepare("SELECT COUNT(*) as total FROM dispositivos WHERE estado_id = (SELECT id FROM estados_dispositivo WHERE estado='En Mantenimiento')").first(),
      c.env.DB.prepare("SELECT COUNT(*) as total FROM dispositivos WHERE estado_id = (SELECT id FROM estados_dispositivo WHERE estado='Dado de Baja')").first(),
      c.env.DB.prepare('SELECT COUNT(*) as total FROM salas').first(),
      c.env.DB.prepare('SELECT COUNT(*) as total FROM profesores').first(),
      c.env.DB.prepare("SELECT COUNT(*) as total FROM prestamos_internos WHERE estado='Activo'").first(),
      c.env.DB.prepare(`SELECT n.*, tn.tipo_novedad, d.codigo_patrimonial, d.marca FROM novedades n LEFT JOIN tipos_novedad tn ON n.tipo_novedad_id=tn.id LEFT JOIN dispositivos d ON n.dispositivo_id=d.id ORDER BY n.fecha_novedad DESC LIMIT 8`).all(),
    ])
    const valorTotal = await c.env.DB.prepare("SELECT SUM(valor_adquisicion) as total FROM dispositivos WHERE estado_id != (SELECT id FROM estados_dispositivo WHERE estado='Dado de Baja')").first() as any
    const porTipo = await c.env.DB.prepare(`SELECT td.nombre_tipo, COUNT(*) as cantidad FROM dispositivos d JOIN tipos_dispositivo td ON d.tipo_id=td.id GROUP BY td.nombre_tipo ORDER BY cantidad DESC LIMIT 8`).all()
    const porSala = await c.env.DB.prepare(`SELECT s.nombre_sala, COUNT(*) as cantidad FROM dispositivos d JOIN salas s ON d.sala_actual_id=s.id GROUP BY s.nombre_sala ORDER BY cantidad DESC`).all()
    const porEstado = await c.env.DB.prepare(`SELECT ed.estado, COUNT(*) as cantidad FROM dispositivos d JOIN estados_dispositivo ed ON d.estado_id=ed.id GROUP BY ed.estado`).all()
    const garantiasVencer = await c.env.DB.prepare(`SELECT g.*, d.codigo_patrimonial, d.marca, d.modelo FROM garantias g JOIN dispositivos d ON g.dispositivo_id=d.id WHERE g.fecha_fin >= date('now') AND g.fecha_fin <= date('now', '+90 days') ORDER BY g.fecha_fin ASC`).all()
    return c.json({
      success: true,
      data: {
        resumen: {
          total_dispositivos: (totalDisp as any)?.total || 0,
          activos: (dispActivos as any)?.total || 0,
          en_mantenimiento: (dispMantenimiento as any)?.total || 0,
          dados_de_baja: (dispBaja as any)?.total || 0,
          total_salas: (totalSalas as any)?.total || 0,
          total_profesores: (totalProfesores as any)?.total || 0,
          prestamos_activos: (prestamosActivos as any)?.total || 0,
          valor_total_inventario: (valorTotal as any)?.total || 0,
        },
        por_tipo: porTipo.results,
        por_sala: porSala.results,
        por_estado: porEstado.results,
        novedades_recientes: novedadesRecientes.results,
        garantias_por_vencer: garantiasVencer.results,
      }
    })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// GET /api/reportes/inventario-completo
reportes.get('/inventario-completo', async (c) => {
  try {
    const result = await c.env.DB.prepare(`
      SELECT d.id, d.codigo_patrimonial, d.numero_serie, d.marca, d.modelo,
        td.nombre_tipo, td.vida_util_meses,
        p.nombre_propietario,
        ed.estado as estado_nombre,
        s.nombre_sala, s.ubicacion_fisica,
        u.nombre_completo as profesor_custodio,
        d.fecha_adquisicion, d.valor_adquisicion,
        ROUND(julianday('now') - julianday(d.fecha_adquisicion)) as dias_en_uso,
        CASE WHEN g.fecha_fin >= date('now') THEN 'Vigente' WHEN g.fecha_fin IS NULL THEN 'Sin garantía' ELSE 'Vencida' END as estado_garantia,
        g.fecha_fin as garantia_hasta
      FROM dispositivos d
      LEFT JOIN tipos_dispositivo td ON d.tipo_id = td.id
      LEFT JOIN propietarios p ON d.propietario_id = p.id
      LEFT JOIN estados_dispositivo ed ON d.estado_id = ed.id
      LEFT JOIN salas s ON d.sala_actual_id = s.id
      LEFT JOIN profesores pr ON s.profesor_custodio_id = pr.id
      LEFT JOIN usuarios u ON pr.usuario_id = u.id
      LEFT JOIN garantias g ON g.dispositivo_id = d.id
      ORDER BY d.codigo_patrimonial`).all()
    return c.json({ success: true, data: result.results })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// GET /api/reportes/auditoria
reportes.get('/auditoria', async (c) => {
  try {
    const { limit } = c.req.query()
    const result = await c.env.DB.prepare(`
      SELECT la.*, u.nombre_completo as usuario_nombre, r.nombre_rol
      FROM log_auditoria la
      LEFT JOIN usuarios u ON la.usuario_id = u.id
      LEFT JOIN roles r ON u.rol_id = r.id
      ORDER BY la.fecha_accion DESC LIMIT ?`).bind(parseInt(limit || '100')).all()
    return c.json({ success: true, data: result.results })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// GET /api/reportes/garantias
reportes.get('/garantias', async (c) => {
  try {
    const result = await c.env.DB.prepare(`
      SELECT g.*, d.codigo_patrimonial, d.marca, d.modelo, td.nombre_tipo,
        CASE WHEN g.fecha_fin >= date('now') THEN 'Vigente' ELSE 'Vencida' END as estado_garantia,
        CAST(julianday(g.fecha_fin) - julianday('now') AS INTEGER) as dias_restantes
      FROM garantias g
      JOIN dispositivos d ON g.dispositivo_id = d.id
      JOIN tipos_dispositivo td ON d.tipo_id = td.id
      ORDER BY g.fecha_fin ASC`).all()
    return c.json({ success: true, data: result.results })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

export default reportes
