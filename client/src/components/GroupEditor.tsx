import { useState } from 'react';
import type { WordGroup } from '../api/types';

const SCENES = ['中小学', '中考', '高考', '四级', '六级', '考研', '雅思', '托福', '通用'];
const TYPES = ['故事', '说明文', '议论文', '新闻', '科普'];
const LENGTHS = ['短(300词)', '中(600词)', '长(1000词)'];

export default function GroupEditor({
  groups: initialGroups,
  reviewWords,
  onGenerate,
  loading,
}: {
  groups: WordGroup[];
  reviewWords: string[];
  onGenerate: (
    groups: WordGroup[],
    settings: { scene: string; type: string; length: string }
  ) => void;
  loading: boolean;
}) {
  const [groups, setGroups] = useState<WordGroup[]>(initialGroups);
  const [scene, setScene] = useState('高考');
  const [type, setType] = useState('故事');
  const [length, setLength] = useState('中(600词)');
  const [dragging, setDragging] = useState<string | null>(null);

  function isReview(w: string): boolean {
    return reviewWords.some((r) => r.toLowerCase() === w.toLowerCase());
  }

  function moveWord(word: string, from: number, to: number) {
    if (from === to) return;
    setGroups((prev) => {
      const next = prev.map((g) => ({ ...g, words: [...g.words] }));
      next[from].words = next[from].words.filter(
        (w) => w.toLowerCase() !== word.toLowerCase()
      );
      if (!next[to].words.some((w) => w.toLowerCase() === word.toLowerCase())) {
        next[to].words.push(word);
      }
      return next;
    });
  }

  function removeWord(from: number, word: string) {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === from
          ? { ...g, words: g.words.filter((w) => w.toLowerCase() !== word.toLowerCase()) }
          : g
      )
    );
  }

  function renameTopic(idx: number, topic: string) {
    setGroups((prev) =>
      prev.map((g, i) => (i === idx ? { ...g, topic } : g))
    );
  }

  function addGroup() {
    setGroups((prev) => [...prev, { topic: '新分组', words: [] }]);
  }

  function submit() {
    const valid = groups.filter((g) => g.words.length > 0);
    onGenerate(valid, { scene, type, length });
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-1">单词分组与生成设置</h2>
      <p className="text-sm text-slate-500 mb-4">
        相关性强的词已自动归为一组（可拖拽单词到其他组调整）
        {reviewWords.length > 0 && (
          <span className="text-blue-500">
            {' '}· 蓝色为复习词 {reviewWords.join('、')}
          </span>
        )}
      </p>

      <div className="space-y-3 mb-4">
        {groups.map((g, gi) => (
          <div key={gi} className="border rounded-lg p-3 bg-white">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-slate-400">第 {gi + 1} 组</span>
              <input
                value={g.topic}
                onChange={(e) => renameTopic(gi, e.target.value)}
                className="flex-1 font-medium border-b border-transparent focus:border-blue-300 focus:outline-none px-1"
              />
              <span className="text-xs text-slate-400">{g.words.length} 词</span>
            </div>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging) {
                  const parts = dragging.split('::');
                  moveWord(parts[1], Number(parts[0]), gi);
                  setDragging(null);
                }
              }}
              className="flex flex-wrap gap-1.5 min-h-10"
            >
              {g.words.map((w) => (
                <span
                  key={w}
                  draggable
                  onDragStart={(e) => {
                    setDragging(gi + '::' + w);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={
                    'inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm border cursor-grab ' +
                    (isReview(w)
                      ? 'bg-blue-50 text-blue-600 border-blue-200'
                      : 'bg-slate-50 text-slate-700 border-slate-200')
                  }
                >
                  {w}
                  <button
                    onClick={() => removeWord(gi, w)}
                    className="text-slate-300 hover:text-red-500"
                  >
                    ×
                  </button>
                </span>
              ))}
              {g.words.length === 0 && (
                <span className="text-xs text-slate-300 self-center">
                  拖拽单词到这里
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addGroup}
        className="text-sm text-blue-600 mb-4 block hover:underline"
      >
        + 新建分组
      </button>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">目标场景</span>
          <select
            value={scene}
            onChange={(e) => setScene(e.target.value)}
            className="w-full px-2 py-1.5 border rounded-lg bg-white"
          >
            {SCENES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">文章类型</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-2 py-1.5 border rounded-lg bg-white"
          >
            {TYPES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">文章长度</span>
          <select
            value={length}
            onChange={(e) => setLength(e.target.value)}
            className="w-full px-2 py-1.5 border rounded-lg bg-white"
          >
            {LENGTHS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <button
        onClick={submit}
        disabled={loading}
        className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? '生成中，请稍候…' : '生成文章'}
      </button>
    </div>
  );
}
