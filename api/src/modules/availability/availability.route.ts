import express, { type Request, type Response } from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('Server is Available!');
});

availabilityRouter.get('/events', (req, res) => {
    res.send({msg: 'crops'})
})