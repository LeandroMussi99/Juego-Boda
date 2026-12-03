import { pool } from '../db.js';

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ error: 'Sesión no válida. Volvé a ingresar.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, numero_mesa, foto_perfil_url, puntos_totales, es_admin FROM invitado WHERE token = ?',
      [token]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Sesión expirada. Volvé a ingresar.' });
    }

    req.invitado = {
      id: rows[0].id,
      nombre: rows[0].nombre,
      numeroMesa: rows[0].numero_mesa,
      fotoPerfilUrl: rows[0].foto_perfil_url,
      puntosTotales: rows[0].puntos_totales,
      esAdmin: Boolean(rows[0].es_admin),
    };

    next();
  } catch (error) {
    console.error('Error en requireAuth:', error);
    res.status(500).json({ error: 'Error al verificar la sesión.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.invitado?.esAdmin) {
    return res.status(403).json({ error: 'No tenés permisos de administrador.' });
  }
  next();
};