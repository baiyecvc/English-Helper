import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { vocabApi } from '../api/client';
import type { VocabWord } from '../api/types';

export default function Vocab() {
  const [vocab, setVocab] = useState<VocabWord[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setVocab(await vocabApi.list());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(word: string) {
    try {
      setVocab(await vocabApi.remove(word));
    } catch {
      /* ignore */
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">生词本</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">{vocab.length} 个词</span>
          {vocab.length > 0 && (
            <Link
              to="/review"
              className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
            >
              复习
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-slate-400">加载中…</p>
      ) : vocab.length === 0 ? (
        <div className="text-center text-slate-400 py-16">
          <p className="text-lg">生词本还是空的</p>
          <p className="text-sm mt-2">学习完成后勾选单词，即可加入生词本</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {vocab.map((v) => (
            <li
              key={v.word}
              className="flex items-center justify-between bg-white border rounded-lg px-3 py-2"
            >
              <span className="font-medium">{v.word}</span>
              <button
                onClick={() => remove(v.word)}
                className="text-slate-300 hover:text-red-500 text-sm"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
