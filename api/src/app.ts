import express, { type Express, type Request, type Response } from 'express';
import { availabilityRouter } from './modules/availability/availability.route.ts';
import router from './routes/index.ts';

const app: Express = express();

app.use('/api/v1', router)

app.get('/', (req: Request, res: Response) => {
  res.send('Welcome To KrishiHut!');
});

// app.listen(3000);

export default app;