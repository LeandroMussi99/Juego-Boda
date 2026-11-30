import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

// GET /api/misiones
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, descripcion, puntos FROM mision');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;