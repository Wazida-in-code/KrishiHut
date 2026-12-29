import 'dotenv/config';
import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import auth from './modules/auth/auth.ts';
import { authTokenRouter } from './modules/auth/auth-token.route.ts';
import router from './routes/index.ts';
import { connectToMongoDB } from './config/db.ts';
import { errorHandler } from './middleware/error-handler.ts';

const app: Express = express();

// Parse URL-encoded bodies (as sent by HTML forms)
app.use(express.urlencoded({ extended: true }));

app.use(express.json({ limit: '5mb' }));

// Only the configured frontend origins may call the API (docs/08 §9).
// Allow both localhost (dev) and the deployed Vercel frontend (prod).
const allowedOrigins = [
    'http://localhost:3000',
    'https://krishihut.vercel.app',
];

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Ensure MongoDB finishes connecting before responding on Vercel cold starts;
// otherwise BetterAuth's background index setup can get frozen mid-handshake
// and close the MongoClient topology permanently.
app.use(async (req, _res, next) => {
    if (req.method === 'OPTIONS') return next();
    await connectToMongoDB();
    return next();
});

// BetterAuth built-in endpoints — register, login, logout, session (docs/08 §1).
// Mounted on its own sub-path because the handler answers every request it gets.
app.use('/api/auth', toNodeHandler(auth));

// JWT issuance (docs/06 §2.2): exchanges BetterAuth session cookie for a JWT.
app.use('/auth', authTokenRouter);

app.use('/api/v1', router)

app.get('/', (req: Request, res: Response) => {
    res.send('Welcome To KrishiHut!');
});

// Centralized error handler (must be after routes).
app.use(errorHandler);

// app.listen(3000);

export default app;
