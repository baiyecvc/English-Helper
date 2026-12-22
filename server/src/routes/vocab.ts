import { Router } from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { getVocab, addVocab, removeVocab } from '../services/store.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthedRequest, res) => {
  res.json(await getVocab(req.userId!));
});

router.post('/', async (req: AuthedRequest, res) => {
  const { words } = req.body as { words: string[] };
  res.json(await addVocab(req.userId!, words || []));
});

router.delete('/:word', async (req: AuthedRequest, res) => {
  res.json(await removeVocab(req.userId!, req.params.word));
});

export default router;
