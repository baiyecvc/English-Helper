import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { initDatabase } from './services/store.js';
import authRoutes from './routes/auth.js';
import wordsRoutes from './routes/words.js';
import articlesRoutes from './routes/articles.js';
import vocabRoutes from './routes/vocab.js';
import reviewRoutes from './routes/review.js';
import historyRoutes from './routes/history.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/words', wordsRoutes);
app.use('/api/articles', articlesRoutes);
app.use('/api/vocab', vocabRoutes);
app.use('/api/review', reviewRoutes);
app.use('/api/history', historyRoutes);

// 托管前端静态文件（前端构建后复制到 public 目录，实现前后端同域名）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.join(__dirname, '../public');
if (fs.existsSync(staticDir)) {
  app.use(express.static(staticDir));
  // SPA fallback：非 /api 的请求都返回 index.html
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

async function start() {
  await initDatabase();
  app.listen(PORT, () => {
    console.log('Server running on http://localhost:' + PORT);
  });
}

start();
