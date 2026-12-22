import { Router } from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { groupWords, correctWords } from '../services/deepseek.js';
import { getVocab } from '../services/store.js';
import type { WordGroup } from '../types.js';

const router = Router();
router.use(requireAuth);

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  const picked: T[] = [];
  while (picked.length < count && copy.length > 0) {
    const i = Math.floor(Math.random() * copy.length);
    picked.push(copy.splice(i, 1)[0]);
  }
  return picked;
}

// 混入复习词 + 相关性分组
router.post('/prepare', async (req: AuthedRequest, res) => {
  try {
    const { words } = req.body as { words: string[] };
    if (!words || words.length === 0) {
      res.status(400).json({ error: '请提供单词' });
      return;
    }
    if (words.length > 100) {
      res.status(400).json({ error: '一次最多 100 个单词，请分批学习' });
      return;
    }

    // 从生词本随机抽 1~2 个复习词
    const vocab = await getVocab(req.userId!);
    const reviewCount = vocab.length > 0 ? (Math.random() < 0.5 ? 1 : 2) : 0;
    const reviewWords = pickRandom(vocab, Math.min(reviewCount, vocab.length)).map(
      (v) => v.word
    );

    // 合并去重
    const all = [...new Set([...words, ...reviewWords])];

    // 分组：<=15 直接一组，否则相关性分组
    let groups: WordGroup[];
    if (all.length <= 15) {
      groups = [{ topic: '全部单词', words: all }];
    } else {
      groups = await groupWords(all);
    }

    res.json({ reviewWords, groups });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// 自动纠错拼写错误的单词
router.post('/correct', async (req: AuthedRequest, res) => {
  try {
    const { words } = req.body as { words: string[] };
    if (!words || words.length === 0) {
      res.status(400).json({ error: '请提供单词' });
      return;
    }
    if (words.length > 100) {
      res.status(400).json({ error: '一次最多 100 个单词' });
      return;
    }
    const corrections = await correctWords(words);
    res.json({ corrections });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
