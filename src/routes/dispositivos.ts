import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const dispositivos = new Hono<{ Bindings: Bindings }>()

// GET /api/dispositivos - Listar todos con joins
dispositivos.get('/', async (c) => {
  try {
    const { search, estado, sala, tipo } = c.req.query()
    let query = `
      SELECT d.*, 
        td.nombre_tipo, td.vida_util_meses,
        p.nombre_propietario,
        ed.estado as estado_nombre,
        s.nombre_sala, s.ubicacion_fisica,
        pr.id as profesor_id,
        u.nombre_completo as profesor_nombre
      FROM dispositivos d
      LEFT JOIN tipos_dispositivo td ON d.tipo_id = td.id
      LEFT JOIN propietarios p ON d.propietario_id = p.id
      LEFT JOIN estados_dispositivo ed ON d.estado_id = ed.id
      LEFT JOIN salas s ON d.sala_actual_id = s.id
      LEFT JOIN profesores pr ON s.profesor_custodio_id = pr.id
      LEFT JOIN usuarios u ON pr.usuario_id = u.id
      WHERE 1=1`
    const params: any[] = []
    if (search) { query += ` AND (d.codigo_patrimonial LIKE ? OR d.marca LIKE ? OR d.modelo LIKE ? OR d.numero_serie LIKE ?)`; params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`) }
    if (estado) { query += ` AND d.estado_id = ?`; params.push(estado) }
    if (sala) { query += ` AND d.sala_actual_id = ?`; params.push(sala) }
    if (tipo) { query += ` AND d.tipo_id = ?`; params.push(tipo) }
    query += ` ORDER BY d.created_at DESC`
    const result = await c.env.DB.prepare(query).bind(...params).all()
    return c.json({ success: true, data: result.results })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// GET /api/dispositivos/:id
dispositivos.get('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const device = await c.env.DB.prepare(`
      SELECT d.*, td.nombre_tipo, td.vida_util_meses, p.nombre_propietario,
        ed.estado as estado_nombre, s.nombre_sala, u.nombre_completo as profesor_nombre
      FROM dispositivos d
      LEFT JOIN tipos_dispositivo td ON d.tipo_id = td.id
      LEFT JOIN propietarios p ON d.propietario_id = p.id
      LEFT JOIN estados_dispositivo ed ON d.estado_id = ed.id
      LEFT JOIN salas s ON d.sala_actual_id = s.id
      LEFT JOIN profesores pr ON s.profesor_custodio_id = pr.id
      LEFT JOIN usuarios u ON pr.usuario_id = u.id
      WHERE d.id = ?`).bind(id).first()
    if (!device) return c.json({ success: false, error: 'Dispositivo no encontrado' }, 404)
    const novedades = await c.env.DB.prepare(`
      SELECT n.*, tn.tipo_novedad, u.nombre_completo as usuario_nombre
      FROM novedades n
      LEFT JOIN tipos_novedad tn ON n.tipo_novedad_id = tn.id
      LEFT JOIN usuarios u ON n.usuario_registra_id = u.id
      WHERE n.dispositivo_id = ? ORDER BY n.fecha_novedad DESC`).bind(id).all()
    const garantias = await c.env.DB.prepare(`SELECT * FROM garantias WHERE dispositivo_id = ?`).bind(id).all()
    const prestamos = await c.env.DB.prepare(`
      SELECT pi.*, u.nombre_completo as profesor_nombre
      FROM prestamos_internos pi
      LEFT JOIN profesores pr ON pi.profesor_autoriza_id = pr.id
      LEFT JOIN usuarios u ON pr.usuario_id = u.id
      WHERE pi.dispositivo_id = ? ORDER BY pi.fecha_prestamo DESC`).bind(id).all()
    return c.json({ success: true, data: { ...device, novedades: novedades.results, garantias: garantias.results, prestamos: prestamos.results } })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// POST /api/dispositivos
dispositivos.post('/', async (c) => {
  try {
    const body = await c.req.json()
    const { codigo_patrimonial, numero_serie, tipo_id, propietario_id, estado_id, sala_actual_id, marca, modelo, fecha_adquisicion, valor_adquisicion } = body
    if (!codigo_patrimonial || !tipo_id || !propietario_id || !estado_id || !sala_actual_id) {
      return c.json({ success: false, error: 'Campos obligatorios faltantes' }, 400)
    }
    const result = await c.env.DB.prepare(`
      INSERT INTO dispositivos (codigo_patrimonial, numero_serie, tipo_id, propietario_id, estado_id, sala_actual_id, marca, modelo, fecha_adquisicion, valor_adquisicion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(codigo_patrimonial, numero_serie || null, tipo_id, propietario_id, estado_id, sala_actual_id, marca || null, modelo || null, fecha_adquisicion || null, valor_adquisicion || null).run()
    const newId = result.meta.last_row_id
    // Registrar novedad de alta
    await c.env.DB.prepare(`INSERT INTO novedades (dispositivo_id, tipo_novedad_id, usuario_registra_id, descripcion) VALUES (?, 1, 1, ?)`).bind(newId, `Alta inicial de dispositivo ${codigo_patrimonial}`).run()
    await c.env.DB.prepare(`INSERT INTO log_auditoria (usuario_id, accion, tabla_afectada, registro_id, detalle) VALUES (1, 'ALTA_DISPOSITIVO', 'dispositivos', ?, ?)`).bind(newId, `Nuevo dispositivo: ${codigo_patrimonial}`).run()
    return c.json({ success: true, data: { id: newId } }, 201)
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// PUT /api/dispositivos/:id
dispositivos.put('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    const { tipo_id, propietario_id, estado_id, sala_actual_id, marca, modelo, fecha_adquisicion, valor_adquisicion } = body
    await c.env.DB.prepare(`
      UPDATE dispositivos SET tipo_id=?, propietario_id=?, estado_id=?, sala_actual_id=?, marca=?, modelo=?, fecha_adquisicion=?, valor_adquisicion=?
      WHERE id=?`).bind(tipo_id, propietario_id, estado_id, sala_actual_id, marca, modelo, fecha_adquisicion, valor_adquisicion, id).run()
    await c.env.DB.prepare(`INSERT INTO log_auditoria (usuario_id, accion, tabla_afectada, registro_id, detalle) VALUES (1, 'EDITAR_DISPOSITIVO', 'dispositivos', ?, 'Dispositivo actualizado')`).bind(id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

// DELETE /api/dispositivos/:id - Baja lógica
dispositivos.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const estadoBaja = await c.env.DB.prepare(`SELECT id FROM estados_dispositivo WHERE estado='Dado de Baja'`).first() as any
    await c.env.DB.prepare(`UPDATE dispositivos SET estado_id=? WHERE id=?`).bind(estadoBaja?.id || 3, id).run()
    await c.env.DB.prepare(`INSERT INTO novedades (dispositivo_id, tipo_novedad_id, usuario_registra_id, descripcion) VALUES (?, 7, 1, 'Baja del dispositivo registrada por el Tesorero')`).bind(id).run()
    await c.env.DB.prepare(`INSERT INTO log_auditoria (usuario_id, accion, tabla_afectada, registro_id, detalle) VALUES (1, 'BAJA_DISPOSITIVO', 'dispositivos', ?, 'Baja lógica ejecutada')`).bind(id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ success: false, error: e.message }, 500)
  }
})

export default dispositivos
