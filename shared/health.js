const { Router } = require('express');

/**
 * @param {() => Promise<void>} readyCheck  async fn that throws if not ready
 * @returns Express Router with /health/live and /health/ready
 */
const healthRouter = (readyCheck) => {
  const router = Router();

  // Liveness: "is the process alive?" — Kubernetes restarts on failure
  router.get('/health/live', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Readiness: "can it serve traffic?" — Kubernetes removes from LB on failure
  router.get('/health/ready', async (_req, res) => {
    try {
      await readyCheck();
      res.json({ status: 'ready', timestamp: new Date().toISOString() });
    } catch (err) {
      res.status(503).json({
        status: 'not ready',
        error: err.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  return router;
};

module.exports = healthRouter;