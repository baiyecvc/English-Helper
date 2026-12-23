import { useState } from 'react';
import type { Article, ArticleGlossary } from '../api/types';

function findGlossary(
  glossary: Record<string, ArticleGlossary>,
  word: string
): ArticleGlossary | null {
  const key = word.toLowerCase();
  if (glossary[key]) return glossary[key];
  const found = Object.keys(glossary).find(
    (k) => k.toLowerCase() === key
  );
  return found ? glossary[found] : null;
}

export default function ArticleView({
  article,
  reviewWords,
  onRegenerate,
}: {
  article: Article;
  reviewWords: string[];
  onRegenerate?: () => void;
}) {
  const [popup, setPopup] = useState<string | null>(null);

  const entry = popup ? findGlossary(article.glossary, popup) : null;

  function renderContent() {
    const parts = article.content.split('**');
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        const isReview = reviewWords.some(
          (w) => w.toLowerCase() === part.toLowerCase()
        );
        return (
          <strong
            key={i}
            onClick={() => setPopup(part)}
            className={
              'cursor-pointer border-b-2 px-0.5 ' +
              (isReview
                ? 'text-blue-600 border-blue-300 hover:bg-blue-50'
                : 'text-slate-900 border-slate-400 hover:bg-slate-100')
            }
          >
            {part}
          </strong>
        );
      }
      return <span key={i}>{part}</span>;
    });
  }

  return (
    <div className="relative">
      <h2 className="text-xl font-bold mb-4">{article.title}</h2>
      <p className="text-sm text-slate-400 mb-4">点击加粗单词查看释义</p>
      <article className="text-base leading-7 sm:leading-8 text-slate-800 whitespace-pre-wrap">
        {renderContent()}
      </article>

      {onRegenerate && (
        <button
          onClick={onRegenerate}
          className="mt-4 text-sm text-blue-600 hover:underline"
        >
          重新生成这篇文章
        </button>
      )}

      {popup && entry && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
          onClick={() => setPopup(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-bold">{popup}</h3>
              <button
                onClick={() => setPopup(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
            {entry.phonetic && (
              <p className="text-slate-500 mb-2">{entry.phonetic}</p>
            )}
            <p className="text-slate-700 mb-3">
              <span className="text-slate-400 text-sm">释义：</span>
              {entry.meaning}
            </p>
            {entry.example && (
              <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600">
                <p className="text-slate-400 mb-1">文中例句</p>
                {entry.example}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
