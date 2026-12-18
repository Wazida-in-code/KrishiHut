import express, { type Express, type Request, type Response } from 'express';

const app: Express = express();

app.get('/', (req: Request, res: Response) => {
  res.send('Welcome To KrishiHut!');
});

// app.listen(3000);

export default app;