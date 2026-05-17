import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const catalogos = new Hono<{ Bindings: Bindings }>()

// Roles
catalogos.get('/roles', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM roles ORDER BY id').all()
  return c.json({ success: true, data: r.results })
})

// Tipos de dispositivo
catalogos.get('/tipos-dispositivo', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM tipos_dispositivo ORDER BY nombre_tipo').all()
  return c.json({ success: true, data: r.results })
})
catalogos.post('/tipos-dispositivo', async (c) => {
  const { nombre_tipo, vida_util_meses } = await c.req.json()
  const r = await c.env.DB.prepare('INSERT INTO tipos_dispositivo (nombre_tipo, vida_util_meses) VALUES (?, ?)').bind(nombre_tipo, vida_util_meses || 60).run()
  return c.json({ success: true, data: { id: r.meta.last_row_id } }, 201)
})
catalogos.delete('/tipos-dispositivo/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM tipos_dispositivo WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ success: true })
})

// Propietarios
catalogos.get('/propietarios', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM propietarios ORDER BY nombre_propietario').all()
  return c.json({ success: true, data: r.results })
})
catalogos.post('/propietarios', async (c) => {
  const { nombre_propietario, nit } = await c.req.json()
  const r = await c.env.DB.prepare('INSERT INTO propietarios (nombre_propietario, nit) VALUES (?, ?)').bind(nombre_propietario, nit || null).run()
  return c.json({ success: true, data: { id: r.meta.last_row_id } }, 201)
})

// Estados
catalogos.get('/estados', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM estados_dispositivo ORDER BY estado').all()
  return c.json({ success: true, data: r.results })
})

// Tipos de novedad
catalogos.get('/tipos-novedad', async (c) => {
  const r = await c.env.DB.prepare('SELECT * FROM tipos_novedad ORDER BY tipo_novedad').all()
  return c.json({ success: true, data: r.results })
})

// Salas
catalogos.get('/salas', async (c) => {
  const r = await c.env.DB.prepare(`
    SELECT s.*, p.nombre_propietario, u.nombre_completo as profesor_nombre, pr.documento_identidad,
      (SELECT COUNT(*) FROM dispositivos d WHERE d.sala_actual_id = s.id AND d.estado_id != 3) as total_dispositivos
    FROM salas s
    LEFT JOIN profesores pr ON s.profesor_custodio_id = pr.id
    LEFT JOIN usuarios u ON pr.usuario_id = u.id
    LEFT JOIN propietarios p ON p.id = 1
    ORDER BY s.nombre_sala`).all()
  return c.json({ success: true, data: r.results })
})
catalogos.post('/salas', async (c) => {
  const { nombre_sala, ubicacion_fisica, profesor_custodio_id } = await c.req.json()
  if (!nombre_sala || !profesor_custodio_id) return c.json({ success: false, error: 'Faltan campos obligatorios' }, 400)
  const r = await c.env.DB.prepare('INSERT INTO salas (nombre_sala, ubicacion_fisica, profesor_custodio_id) VALUES (?, ?, ?)').bind(nombre_sala, ubicacion_fisica || null, profesor_custodio_id).run()
  return c.json({ success: true, data: { id: r.meta.last_row_id } }, 201)
})
catalogos.put('/salas/:id', async (c) => {
  const { nombre_sala, ubicacion_fisica, profesor_custodio_id } = await c.req.json()
  await c.env.DB.prepare('UPDATE salas SET nombre_sala=?, ubicacion_fisica=?, profesor_custodio_id=? WHERE id=?').bind(nombre_sala, ubicacion_fisica, profesor_custodio_id, c.req.param('id')).run()
  return c.json({ success: true })
})
catalogos.delete('/salas/:id', async (c) => {
  await c.env.DB.prepare('DELETE FROM salas WHERE id=?').bind(c.req.param('id')).run()
  return c.json({ success: true })
})

// Profesores
catalogos.get('/profesores', async (c) => {
  const r = await c.env.DB.prepare(`
    SELECT pr.*, u.nombre_completo, u.email, u.activo, r.nombre_rol,
      (SELECT COUNT(*) FROM salas s WHERE s.profesor_custodio_id = pr.id) as salas_a_cargo
    FROM profesores pr
    LEFT JOIN usuarios u ON pr.usuario_id = u.id
    LEFT JOIN roles r ON u.rol_id = r.id
    ORDER BY u.nombre_completo`).all()
  return c.json({ success: true, data: r.results })
})
catalogos.post('/profesores', async (c) => {
  const { nombre_completo, email, documento_identidad, departamento } = await c.req.json()
  const usuRes = await c.env.DB.prepare(`INSERT INTO usuarios (rol_id, nombre_completo, email, password_hash, activo) VALUES (5, ?, ?, 'prof123', 1)`).bind(nombre_completo, email).run()
  const profRes = await c.env.DB.prepare('INSERT INTO profesores (usuario_id, documento_identidad, departamento) VALUES (?, ?, ?)').bind(usuRes.meta.last_row_id, documento_identidad, departamento || null).run()
  return c.json({ success: true, data: { id: profRes.meta.last_row_id } }, 201)
})

// Usuarios
catalogos.get('/usuarios', async (c) => {
  const r = await c.env.DB.prepare(`SELECT u.*, r.nombre_rol FROM usuarios u LEFT JOIN roles r ON u.rol_id = r.id ORDER BY u.nombre_completo`).all()
  return c.json({ success: true, data: r.results })
})

export default catalogos
