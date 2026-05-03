import app from './app.js';
import connectDB from './config/db.js';
import ensureAdminUser from './scripts/ensureAdminUser.js';

const port = process.env.PORT || 3000;

const bootstrap = async () => {
    const isDatabaseConnected = await connectDB();

    if (isDatabaseConnected) {
        try {
            await ensureAdminUser();
        } catch (error) {
            console.warn('Default admin setup failed:', error.message);
        }
    }

    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);

        if (!isDatabaseConnected) {
            console.warn('MongoDB is unavailable. AI routes can still work, but DB-backed routes may fail until the connection is restored.');
        }
    });
};

bootstrap();
