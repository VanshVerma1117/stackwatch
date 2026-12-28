import { requireApiKey } from './middleware/apiKey.js';
import { pool } from './db.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();

app.use (helmet());
app.use (express.json({limit: '100kb'}));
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

app.post('/events' , requireApiKey , async (req , res ) => {
  const { message , stack_trace , event_id, payload} = req.body ?? {};

  if(typeof message !== 'string' || message.trim() === ''){
    res.status(400).json({error:'message is required'});
    return;
  }
  if(stack_trace !== undefined && typeof stack_trace !== 'string'){
    res.status(400).json({error: 'stack_trace must be a string'});
    return;
  }
  if(event_id !== undefined && typeof event_id !== 'string'){
    res.status(400).json({error:'event_id must be a string'});
    return;
  }
  if(payload !== undefined && (typeof payload !== 'object' || payload === null || Array.isArray(payload))){
    res.status(400).json({error:'Payload must be an object'});
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO events (project_id, event_id, message, stack_trace, payload)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id , created_at`,
      [
        res.locals.project_id,
        event_id ?? null,
        message,
        stack_trace ?? null,
        payload ? JSON.stringify(payload) : null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === '23505'){
      res.status(409).json({error: 'Duplicate event_id'});
      return
    }
    throw err;
  }
});

export default app;