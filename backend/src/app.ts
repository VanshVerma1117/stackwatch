import { pool } from './db.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();

app.use (helmet());
app.use (express.json({limit: '10kb'}));
app.use (cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
}))

app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT now()');
    res.json({ ok: true, time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false });
  }
});

export default app;