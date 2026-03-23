const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Backend is running');
});

app.get('/api/test', (req, res) => {
    res.json({ message: 'Hello from backend' });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});