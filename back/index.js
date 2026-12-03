import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './db.js';
import invitadosRoutes from './routes/invitados.js';
import misionesRoutes from './routes/misiones.js';
import capturasRoutes from './routes/capturas.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);

const origenesPermitidos = [
  process.env.FRONT_URL,
  'http://localhost:5173',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origenesPermitidos.length === 0 || origenesPermitidos.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error('Origen no permitido por CORS'));
    },
  })
);

app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'OK', db: 'Conectada' });
  } catch (error) {
    console.error('Error en /api/health:', error);
    res.status(500).json({ status: 'ERROR' });
  }
});

app.use('/api/invitados', invitadosRoutes);
app.use('/api/misiones', misionesRoutes);
app.use('/api/capturas', capturasRoutes);

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Servidor Node corriendo en http://localhost:${PORT}`);
});