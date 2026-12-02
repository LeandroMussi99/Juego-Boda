import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

// Helper para convertir snake_case de MySQL a camelCase para React
const mapInvitado = (row) => ({
  id: row.id,
  nombre: row.nombre,
  numeroMesa: row.numero_mesa,
  fotoPerfilUrl: row.foto_perfil_url,
  puntosTotales: row.puntos_totales,
  esAdmin: Boolean(row.es_admin),
});

// POST /api/invitados/login
router.post('/login', async (req, res) => {
  const { nombre, numeroMesa, fotoPerfilUrl } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT * FROM invitado WHERE nombre = ? AND numero_mesa = ?',
      [nombre, numeroMesa]
    );

    if (rows.length > 0) {
      const invitado = rows[0];
      if (fotoPerfilUrl) {
        await pool.query(
          'UPDATE invitado SET foto_perfil_url = ? WHERE id = ?',
          [fotoPerfilUrl, invitado.id]
        );
        invitado.foto_perfil_url = fotoPerfilUrl;
      }
      return res.json(mapInvitado(invitado));
    }

    const [result] = await pool.query(
      'INSERT INTO invitado (nombre, numero_mesa, foto_perfil_url, puntos_totales, es_admin) VALUES (?, ?, ?, 0, false)',
      [nombre, numeroMesa, fotoPerfilUrl || null]
    );

    const [nuevo] = await pool.query('SELECT * FROM invitado WHERE id = ?', [result.insertId]);
    res.json(mapInvitado(nuevo[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/invitados
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM invitado');
    res.json(rows.map(mapInvitado));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/invitados/ranking
router.get('/ranking', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT nombre, puntos_totales AS puntos, foto_perfil_url AS fotoPerfilUrl
      FROM invitado
      ORDER BY puntos_totales DESC, ultima_mision_completada ASC
      LIMIT 10
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/invitados/:id 
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM invitado WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/invitados/:id/admin
router.put('/:id/admin', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('UPDATE invitado SET es_admin = true WHERE id = ?', [id]);
    const [rows] = await pool.query('SELECT * FROM invitado WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/invitados/:id/quitar-admin
router.put('/:id/quitar-admin', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === 1) {
      return res.status(403).json({ error: 'No se puede degradar al Super Admin.' });
    }
    await pool.query('UPDATE invitado SET es_admin = false WHERE id = ?', [id]);
    const [rows] = await pool.query('SELECT * FROM invitado WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;