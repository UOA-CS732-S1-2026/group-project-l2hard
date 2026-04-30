import app from './app.js';
import connectDB from './config/db.js';

const port = process.env.PORT || 3000;

const bootstrap = async () => {
    const isDatabaseConnected = await connectDB();

    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);

        if (!isDatabaseConnected) {
            console.warn('MongoDB is unavailable. AI routes can still work, but DB-backed routes may fail until the connection is restored.');
        }
    });
};

bootstrap();
