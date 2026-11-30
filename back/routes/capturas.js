import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

// POST /api/capturas
router.post('/', async (req, res) => {
  const { invitadoId, misionId, urlMultimedia } = req.body;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Regla anti-trampas
    const [existe] = await conn.query(
      'SELECT id FROM captura WHERE invitado_id = ? AND mision_id = ?',
      [invitadoId, misionId]
    );
    if (existe.length > 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Ya completaste esta misión.' });
    }

    // 2. Buscar puntos de la misión
    const [misiones] = await conn.query('SELECT puntos FROM mision WHERE id = ?', [misionId]);
    if (misiones.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Misión no encontrada' });
    }
    const puntos = misiones[0].puntos;

    // 3. Guardar captura como PENDIENTE
    const [result] = await conn.query(
      'INSERT INTO captura (invitado_id, mision_id, url_multimedia, estado_validacion) VALUES (?, ?, ?, "PENDIENTE")',
      [invitadoId, misionId, urlMultimedia]
    );

    // 4. Sumar puntos y actualizar hora de desempate
    await conn.query(
      'UPDATE invitado SET puntos_totales = puntos_totales + ?, ultima_mision_completada = NOW() WHERE id = ?',
      [puntos, invitadoId]
    );

    await conn.commit();
    res.json({ id: result.insertId, invitadoId, misionId, urlMultimedia, estadoValidacion: 'PENDIENTE' });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    conn.release();
  }
});

// GET /api/capturas/completadas/:invitadoId
router.get('/completadas/:invitadoId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT mision_id FROM captura WHERE invitado_id = ?',
      [req.params.invitadoId]
    );
    res.json(rows.map((r) => r.mision_id));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/capturas/pendientes
router.get('/pendientes', async (req, res) => {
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
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/capturas/:id/aprobar
router.put('/:id/aprobar', async (req, res) => {
  try {
    await pool.query('UPDATE captura SET estado_validacion = "APROBADA" WHERE id = ?', [req.params.id]);
    res.sendStatus(200);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/capturas/:id/rechazar
router.delete('/:id/rechazar', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(`
      SELECT c.invitado_id, m.puntos
      FROM captura c
      JOIN mision m ON c.mision_id = m.id
      WHERE c.id = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Captura no encontrada' });
    }

    const { invitado_id, puntos } = rows[0];

    await conn.query(
      'UPDATE invitado SET puntos_totales = puntos_totales - ? WHERE id = ?',
      [puntos, invitado_id]
    );
    await conn.query('DELETE FROM captura WHERE id = ?', [req.params.id]);

    await conn.commit();
    res.sendStatus(200);
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    conn.release();
  }
});

export default router;