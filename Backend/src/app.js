import express from 'express';
import dotenv from 'dotenv';
import "./models/index.js";
import apiRouter from './routes/api.js';
import cors from 'cors';

dotenv.config();

const parseAllowedOrigins = (value = '') =>
    value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    ...parseAllowedOrigins(process.env.CLIENT_ORIGIN),
    ...parseAllowedOrigins(process.env.CORS_ORIGINS),
];

const app = express();

app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'geolocation=(self)');
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }

        callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
}));


app.get('/', (req, res) => {
    res.send('Backend is running');
});

app.get('/healthz', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

//api routes
app.use('/api', apiRouter);

export default app;
