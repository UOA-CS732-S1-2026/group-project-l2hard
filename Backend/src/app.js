import express from 'express';
import dotenv from 'dotenv';
import './models/index.js';
import apiRouter from './routes/api.js';
import cors from 'cors';

dotenv.config();

const app = express();

const defaultOrigins = ['http://localhost:5173'];
const configuredOrigins = [
  process.env.CLIENT_ORIGIN,
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
]
  .map((origin) => origin?.trim())
  .filter(Boolean);
const allowedOrigins = configuredOrigins.length ? configuredOrigins : defaultOrigins;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
}));

app.get('/', (req, res) => {
  res.send('Backend is running');
});

app.use('/api', apiRouter);

export default app;
