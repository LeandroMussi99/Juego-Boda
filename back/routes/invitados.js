import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

const mapInvitado = (row) => ({
  id: row.id,
  nombre: row.nombre,
  numeroMesa: row.numero_mesa,
  fotoPerfilUrl: row.foto_perfil_url,
  puntosTotales: row.puntos_totales,
  esAdmin: Boolean(row.es_admin),
});

const normalizarNombre = (texto) =>
  String(texto || '').trim().replace(/\s+/g, ' ');

// POST /api/invitados/login
router.post('/login', async (req, res) => {
  const { nombre, numeroMesa, fotoPerfilUrl } = req.body || {};
  const nombreLimpio = normalizarNombre(nombre);
  const mesaNum = Number(numeroMesa);

  if (!nombreLimpio || nombreLimpio.length > 60) {
    return res.status(400).json({ error: 'Ingresá un nombre válido (máximo 60 caracteres).' });
  }
  if (!Number.isInteger(mesaNum) || mesaNum < 1 || mesaNum > 999) {
    return res.status(400).json({ error: 'Ingresá un número de mesa válido.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT * FROM invitado WHERE LOWER(TRIM(nombre)) = LOWER(?) AND numero_mesa = ?',
      [nombreLimpio, mesaNum]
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
      [nombreLimpio, mesaNum, fotoPerfilUrl || null]
    );

    const [nuevo] = await pool.query('SELECT * FROM invitado WHERE id = ?', [result.insertId]);
    res.json(mapInvitado(nuevo[0]));
  } catch (error) {
    console.error('Error en POST /api/invitados/login:', error);
    res.status(500).json({ error: 'No pudimos completar el ingreso. Intentá de nuevo.' });
  }
});

// GET /api/invitados
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM invitado ORDER BY id ASC');
    res.json(rows.map(mapInvitado));
  } catch (error) {
    console.error('Error en GET /api/invitados:', error);
    res.status(500).json({ error: 'Error al cargar invitados.' });
  }
});

// GET /api/invitados/ranking
router.get('/ranking', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT id, nombre, puntos_totales AS puntos, foto_perfil_url AS fotoPerfilUrl
      FROM invitado
      ORDER BY puntos_totales DESC, ultima_mision_completada ASC
      LIMIT 10
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error en GET /api/invitados/ranking:', error);
    res.status(500).json({ error: 'Error al cargar el ranking.' });
  }
});

// GET /api/invitados/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM invitado WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado.' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    console.error('Error en GET /api/invitados/:id:', error);
    res.status(500).json({ error: 'Error al obtener el perfil.' });
  }
});

// PUT /api/invitados/:id/admin
router.put('/:id/admin', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('UPDATE invitado SET es_admin = true WHERE id = ?', [id]);
    const [rows] = await pool.query('SELECT * FROM invitado WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado.' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    console.error('Error en PUT /admin:', error);
    res.status(500).json({ error: 'Error al otorgar permisos.' });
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
    if (rows.length === 0) return res.status(404).json({ error: 'Invitado no encontrado.' });
    res.json(mapInvitado(rows[0]));
  } catch (error) {
    console.error('Error en PUT /quitar-admin:', error);
    res.status(500).json({ error: 'Error al quitar permisos.' });
  }
});

export default router;