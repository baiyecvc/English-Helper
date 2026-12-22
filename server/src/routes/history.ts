import { Router } from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { getHistory } from '../services/store.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  res.json(await getHistory(req.userId!));
});

export default router;
