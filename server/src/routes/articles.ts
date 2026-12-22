import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { generateArticle } from '../services/deepseek.js';
import { addHistory } from '../services/store.js';
import type { WordGroup, ArticleGroup, Article, ArticleFailure } from '../types.js';

const router = Router();
router.use(requireAuth);

router.post('/generate', async (req: AuthedRequest, res) => {
  try {
    const body = req.body as {
      groups: WordGroup[];
      reviewWords: string[];
      scene: string;
      type: string;
      length: string;
    };
    const { groups, reviewWords = [], scene, type, length } = body;
    if (!groups || groups.length === 0) {
      res.status(400).json({ error: '请提供分组' });
      return;
    }

    const articles: Article[] = [];
    const failures: ArticleFailure[] = [];
    for (const g of groups) {
      try {
        const article = await generateArticle(g.words, { scene, type, length });
        articles.push({ ...article, targetWords: g.words });
      } catch (e) {
        failures.push({ topic: g.topic, words: g.words, error: (e as Error).message });
      }
    }

    // 全部失败则报错，部分失败则返回成功部分 + 失败信息
    if (articles.length === 0 && failures.length > 0) {
      res.status(502).json({ error: '文章生成失败：' + failures[0].error });
      return;
    }

    const allWords = [...new Set(groups.flatMap((g) => g.words))];
    const group: ArticleGroup = {
      id: randomUUID(),
      createdAt: Date.now(),
      words: allWords,
      reviewWords,
      scene,
      type,
      length,
      articles,
      failures: failures.length > 0 ? failures : undefined,
    };

    await addHistory(req.userId!, group);
    res.json(group);
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
