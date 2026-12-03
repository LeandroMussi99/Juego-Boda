import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

const esUrlCloudinaryValida = (url) =>
  typeof url === 'string' && url.startsWith('https://res.cloudinary.com/');

// POST /api/capturas (Autenticado)
router.post('/', requireAuth, async (req, res) => {
  const { misionId, urlMultimedia } = req.body || {};
  const invitadoId = req.invitado.id;

  if (!misionId || !urlMultimedia) {
    return res.status(400).json({ error: 'Faltan datos obligatorios para guardar la captura.' });
  }
  if (!esUrlCloudinaryValida(urlMultimedia)) {
    return res.status(400).json({ error: 'La URL del archivo no es válida.' });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [misiones] = await conn.query('SELECT puntos FROM mision WHERE id = ?', [misionId]);
    if (misiones.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Misión no encontrada.' });
    }
    const puntos = misiones[0].puntos;

    const [result] = await conn.query(
      'INSERT INTO captura (invitado_id, mision_id, url_multimedia, estado_validacion) VALUES (?, ?, ?, ?)',
      [invitadoId, misionId, urlMultimedia, 'PENDIENTE']
    );

    await conn.query(
      'UPDATE invitado SET puntos_totales = puntos_totales + ?, ultima_mision_completada = NOW() WHERE id = ?',
      [puntos, invitadoId]
    );

    await conn.commit();
    res.json({
      id: result.insertId,
      invitadoId,
      misionId,
      urlMultimedia,
      estadoValidacion: 'PENDIENTE'
    });
  } catch (error) {
    if (conn) {
      await conn.rollback().catch(() => {});
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya completaste esta misión.' });
    }
    console.error('Error en POST /api/capturas:', error);
    res.status(500).json({ error: 'No se pudo guardar la captura. Intentá de nuevo.' });
  } finally {
    if (conn) conn.release();
  }
});

// GET /api/capturas/completadas/:invitadoId (Autenticado)
router.get('/completadas/:invitadoId', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT mision_id FROM captura WHERE invitado_id = ?',
      [req.invitado.id]
    );
    res.json(rows.map((r) => r.mision_id));
  } catch (error) {
    console.error('Error en GET /completadas:', error);
    res.status(500).json({ error: 'Error al cargar misiones completadas.' });
  }
});

// GET /api/capturas/pendientes (Solo Admin)
router.get('/pendientes', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        c.id,
        c.url_multimedia AS urlMultimedia,
        i.nombre AS nombreInvitado,
        m.descripcion AS descripcionMision,
        m.puntos AS puntosMision
      FROM captura c
      JOIN invitado i ON c.invitado_id = i.id
      JOIN mision m ON c.mision_id = m.id
      WHERE c.estado_validacion = 'PENDIENTE'
      ORDER BY c.id DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error en GET /pendientes:', error);
    res.status(500).json({ error: 'Error al cargar capturas pendientes.' });
  }
});

// GET /api/capturas/aprobadas (Solo Admin)
router.get('/aprobadas', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        c.id,
        c.url_multimedia AS urlMultimedia,
        i.nombre AS nombreInvitado,
        m.descripcion AS descripcionMision,
        m.puntos AS puntosMision
      FROM captura c
      JOIN invitado i ON c.invitado_id = i.id
      JOIN mision m ON c.mision_id = m.id
      WHERE c.estado_validacion = 'APROBADA'
      ORDER BY c.id DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error en GET /aprobadas:', error);
    res.status(500).json({ error: 'Error al cargar capturas aprobadas.' });
  }
});

// GET /api/capturas/muro (Público - últimas 40 aprobadas)
router.get('/muro', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        c.id,
        c.url_multimedia AS urlMultimedia,
        i.nombre AS nombreInvitado,
        i.foto_perfil_url AS fotoPerfilUrl,
        m.descripcion AS descripcionMision
      FROM captura c
      JOIN invitado i ON c.invitado_id = i.id
      JOIN mision m ON c.mision_id = m.id
      WHERE c.estado_validacion = 'APROBADA'
      ORDER BY c.id DESC
      LIMIT 40
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error en GET /muro:', error);
    res.status(500).json({ error: 'Error al cargar el muro de fotos.' });
  }
});

// PUT /api/capturas/:id/aprobar (Solo Admin)
router.put('/:id/aprobar', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE captura SET estado_validacion = ? WHERE id = ?',
      ['APROBADA', req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Captura no encontrada.' });
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Error en PUT /aprobar:', error);
    res.status(500).json({ error: 'Error al aprobar la captura.' });
  }
});

// DELETE /api/capturas/:id/rechazar (Solo Admin)
router.delete('/:id/rechazar', requireAuth, requireAdmin, async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT c.invitado_id, m.puntos
       FROM captura c
       JOIN mision m ON c.mision_id = m.id
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Captura no encontrada.' });
    }

    const { invitado_id, puntos } = rows[0];

    await conn.query(
      'UPDATE invitado SET puntos_totales = GREATEST(puntos_totales - ?, 0) WHERE id = ?',
      [puntos, invitado_id]
    );
    await conn.query('DELETE FROM captura WHERE id = ?', [req.params.id]);

    await conn.commit();
    res.json({ ok: true });
  } catch (error) {
    if (conn) {
      await conn.rollback().catch(() => {});
    }
    console.error('Error en DELETE /rechazar:', error);
    res.status(500).json({ error: 'Error al rechazar la captura.' });
  } finally {
    if (conn) conn.release();
  }
});

export default router;