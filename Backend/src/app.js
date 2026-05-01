import express from 'express';
import dotenv from 'dotenv';
import "./models/index.js";
import apiRouter from './routes/api.js';
import cors from 'cors';

dotenv.config();


const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));


app.get('/', (req, res) => {
    res.send('Backend is running');
});

//api routes
app.use('/api', apiRouter);

export default app;
