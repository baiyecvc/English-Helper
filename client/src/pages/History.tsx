import { useState, useEffect } from 'react';
import { historyApi } from '../api/client';
import type { ArticleGroup } from '../api/types';
import ArticleView from '../components/ArticleView';

export default function History() {
  const [history, setHistory] = useState<ArticleGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    historyApi
      .list()
      .then(setHistory)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-slate-400">加载中…</p>;
  }

  if (history.length === 0) {
    return (
      <div className="text-center text-slate-400 py-16">
        <p className="text-lg">暂无历史记录</p>
        <p className="text-sm mt-2">生成过的文章组会自动保存在这里（保留最新 3 组）</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">历史记录</h2>
      <div className="space-y-3">
        {[...history].reverse().map((g) => {
          const open = openId === g.id;
          return (
            <div key={g.id} className="bg-white border rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenId(open ? null : g.id)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 text-left"
              >
                <div>
                  <p className="font-medium">
                    {new Date(g.createdAt).toLocaleString('zh-CN')}
                  </p>
                  <p className="text-sm text-slate-500">
                    {g.words.length} 个词 · {g.articles.length} 篇文章 · {g.scene} · {g.type}
                  </p>
                </div>
                <span className="text-slate-400">{open ? '收起' : '展开'}</span>
              </button>
              {open && (
                <div className="border-t px-4 py-4 space-y-6">
                  {g.articles.map((a, i) => (
                    <ArticleView key={i} article={a} reviewWords={g.reviewWords} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
