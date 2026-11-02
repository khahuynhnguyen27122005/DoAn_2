// API kiểm tra server và database còn sống:
import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: true,
    status: 'ok',
    database: dbReady ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

export default router;