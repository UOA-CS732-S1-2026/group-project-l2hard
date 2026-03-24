import mongoose from 'mongoose';
import express from 'express';
import dotenv from 'dotenv';
import connectDB from './db.js';

dotenv.config();

const app = express();
const port = 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Backend is running');
});

app.get('/api/test', (req, res) => {
    res.json({ message: 'Hello from backend' });
});

connectDB();

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});