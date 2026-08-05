import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { groupRouter } from './group.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/groups', groupRouter);

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});
