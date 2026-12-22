import { Router } from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { generateReview } from '../services/deepseek.js';

const router = Router();
router.use(requireAuth);

router.post('/generate', async (req: AuthedRequest, res) => {
  try {
    const { words } = req.body as { words: string[] };
    if (!words || words.length === 0) {
      res.status(400).json({ error: '请提供单词' });
      return;
    }
    const questions = await generateReview(words);
    res.json({ questions });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
