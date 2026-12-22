import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { vocabApi, reviewApi } from '../api/client';
import type { ReviewQuestion } from '../api/types';

type Phase = 'loading' | 'question' | 'batchEnd' | 'result';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function comment(rate: number): string {
  if (rate >= 0.9) return '学霸本霸！这些词已经刻进 DNA 了 🎓';
  if (rate >= 0.7) return '很稳！再磨一磨就是满分选手 💪';
  if (rate >= 0.6) return '及格线上跳舞，加把劲更精彩 ✨';
  return '别灰心，错过的都记住了，下次一定行 🌱';
}

export default function Review() {
  const [queue, setQueue] = useState<string[]>([]);
  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [stats, setStats] = useState({ correct: 0, total: 0 });
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');

  async function loadBatch(batchWords: string[], remaining: string[]) {
    setPhase('loading');
    setError('');
    try {
      const res = await reviewApi.generate(batchWords);
      if (res.questions.length === 0) {
        setError('题目生成失败，请重试');
        setPhase('result');
        return;
      }
      setQuestions(res.questions);
      setQueue(remaining);
      setQIndex(0);
      setSelected(null);
      setPhase('question');
    } catch (e) {
      setError((e as Error).message);
      setPhase('result');
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const list = await vocabApi.list();
        const words = shuffle(list.map((v) => v.word));
        if (words.length === 0) {
          setPhase('result');
          return;
        }
        setQueue(words.slice(5));
        await loadBatch(words.slice(0, 5), words.slice(5));
      } catch {
        setError('加载生词本失败');
        setPhase('result');
      }
    }
    init();
  }, []);

  function answer(idx: number) {
    if (selected !== null) return;
    setSelected(idx);
    const q = questions[qIndex];
    setStats((s) => ({
      correct: s.correct + (idx === q.answer ? 1 : 0),
      total: s.total + 1,
    }));
  }

  function next() {
    if (qIndex + 1 < questions.length) {
      setQIndex(qIndex + 1);
      setSelected(null);
    } else {
      setPhase('batchEnd');
    }
  }

  function continueReview() {
    loadBatch(queue.slice(0, 5), queue.slice(5));
  }

  const q = questions[qIndex];
  const rate = stats.total > 0 ? stats.correct / stats.total : 0;

  if (phase === 'loading') {
    return (
      <div className="text-center text-slate-400 py-16">
        正在生成题目…
      </div>
    );
  }

  if (phase === 'result') {
    return (
      <div className="text-center py-12">
        <div className="text-5xl font-bold text-blue-600 mb-2">
          {Math.round(rate * 100)}%
        </div>
        <p className="text-slate-500 mb-1">
          正确 {stats.correct} / {stats.total}
        </p>
        <p className="text-lg font-medium mb-6">{comment(rate)}</p>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
        <Link
          to="/vocab"
          className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
        >
          返回生词本
        </Link>
      </div>
    );
  }

  if (phase === 'batchEnd') {
    return (
      <div className="text-center py-12">
        <p className="text-lg mb-2">本组 5 题完成</p>
        <p className="text-slate-500 mb-6">
          累计正确 {stats.correct} / {stats.total}
        </p>
        {queue.length > 0 ? (
          <div className="flex gap-3 justify-center">
            <button
              onClick={continueReview}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              继续复习（还剩 {queue.length} 词）
            </button>
            <button
              onClick={() => setPhase('result')}
              className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-100"
            >
              结束
            </button>
          </div>
        ) : (
          <button
            onClick={() => setPhase('result')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            查看成绩
          </button>
        )}
      </div>
    );
  }

  // phase === 'question'
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-slate-500">
          第 {qIndex + 1} / {questions.length} 题
        </span>
        <span className="text-sm text-slate-500">
          正确 {stats.correct} / {stats.total}
        </span>
      </div>

      <div className="bg-white border rounded-xl p-6">
        <div className="mb-4">
          <h2 className="text-2xl font-bold">{q.word}</h2>
          {q.phonetic && <p className="text-slate-500">{q.phonetic}</p>}
        </div>
        <p className="text-slate-600 italic mb-4 border-l-4 border-slate-200 pl-3">
          {q.sentence}
        </p>
        <p className="text-sm text-slate-500 mb-3">选择「{q.word}」在句中最合适的中文释义：</p>

        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const isCorrect = i === q.answer;
            const isChosen = i === selected;
            let cls = 'border-slate-200 hover:border-blue-400 hover:bg-blue-50';
            if (selected !== null) {
              if (isCorrect) cls = 'border-green-400 bg-green-50 text-green-700';
              else if (isChosen) cls = 'border-red-400 bg-red-50 text-red-600';
              else cls = 'border-slate-200 opacity-60';
            }
            return (
              <button
                key={i}
                onClick={() => answer(i)}
                disabled={selected !== null}
                className={'w-full text-left px-4 py-2.5 border rounded-lg transition ' + cls}
              >
                <span className="font-medium mr-2">
                  {String.fromCharCode(65 + i)}.
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div
            className={
              'mt-4 rounded-lg px-4 py-3 text-sm ' +
              (selected === q.answer ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600')
            }
          >
            <p className="font-medium mb-1">
              {selected === q.answer ? '✓ 回答正确' : '✗ 正确答案：' + q.options[q.answer]}
            </p>
            <p>{q.explanation}</p>
          </div>
        )}

        {selected !== null && (
          <button
            onClick={next}
            className="w-full mt-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            {qIndex + 1 < questions.length ? '下一题' : '本组完成'}
          </button>
        )}
      </div>
    </div>
  );
}
