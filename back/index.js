import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './db.js';
import invitadosRoutes from './routes/invitados.js';
import misionesRoutes from './routes/misiones.js';
import capturasRoutes from './routes/capturas.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'OK', db: 'Conectada' });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', error: error.message });
  }
});

app.use('/api/invitados', invitadosRoutes);
app.use('/api/misiones', misionesRoutes);
app.use('/api/capturas', capturasRoutes);

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Servidor Node corriendo en http://localhost:${PORT}`);
});