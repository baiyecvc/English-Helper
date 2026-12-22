import { useState } from 'react';
import { wordsApi } from '../api/client';

interface WordItem {
  word: string;
  selected: boolean;
}

function isNoise(word: string): boolean {
  const w = word.trim();
  if (!w) return true;
  if (/^[0-9]+$/.test(w)) return true; // 纯数字
  if (!/[a-zA-Z]/.test(w)) return true; // 无字母
  if (w.length === 1) return true; // 单字符
  return false;
}

export default function WordConfirm({
  words,
  onConfirm,
  onBack,
}: {
  words: string[];
  onConfirm: (selected: string[]) => void;
  onBack: () => void;
}) {
  const [items, setItems] = useState<WordItem[]>(() =>
    words.map((w) => ({ word: w, selected: !isNoise(w) }))
  );
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [newWord, setNewWord] = useState('');
  const [correcting, setCorrecting] = useState(false);
  const [correctResult, setCorrectResult] = useState<
    { original: string; corrected: string }[] | null
  >(null);

  function toggle(idx: number) {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, selected: !it.selected } : it))
    );
  }

  function updateWord(idx: number, val: string) {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, word: val } : it))
    );
  }

  function remove(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function addWord() {
    const w = newWord.trim();
    if (!w) return;
    setItems((prev) => [...prev, { word: w, selected: true }]);
    setNewWord('');
  }

  function allSelect(val: boolean) {
    setItems((prev) => prev.map((it) => ({ ...it, selected: val })));
  }

  async function autoCorrect() {
    const words = items
      .map((it) => it.word.trim())
      .filter((w) => w && /[a-zA-Z]/.test(w));
    if (words.length === 0) return;
    setCorrecting(true);
    try {
      const res = await wordsApi.correct(words);
      const map = new Map(
        res.corrections.map((c) => [c.original.toLowerCase(), c.corrected])
      );
      const changed: { original: string; corrected: string }[] = [];
      const nextItems = items.map((it) => {
        const key = it.word.trim().toLowerCase();
        const corrected = map.get(key);
        if (corrected && corrected.toLowerCase() !== key) {
          changed.push({ original: it.word, corrected });
          return { ...it, word: corrected };
        }
        return it;
      });
      setItems(nextItems);
      setCorrectResult(changed);
    } catch {
      setCorrectResult(null);
    } finally {
      setCorrecting(false);
    }
  }

  function submit() {
    const selected = items
      .filter((it) => it.selected && it.word.trim())
      .map((it) => it.word.trim());
    onConfirm(selected);
  }

  const selectedCount = items.filter((it) => it.selected).length;

  return (
    <div>
      <h2 className="text-lg font-semibold mb-1">确认要背的单词</h2>
      <p className="text-sm text-slate-500 mb-4">
        识别到 {items.length} 个词，已选 {selectedCount} 个
        <span className="text-slate-400">（双击单词可改拼写，点击复选框切换）</span>
      </p>
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => allSelect(true)}
          className="text-sm px-3 py-1 border rounded hover:bg-slate-100"
        >
          全选
        </button>
        <button
          onClick={() => allSelect(false)}
          className="text-sm px-3 py-1 border rounded hover:bg-slate-100"
        >
          清空
        </button>
        <button
          onClick={autoCorrect}
          disabled={correcting}
          className="text-sm px-3 py-1 border rounded hover:bg-slate-100 text-blue-600 border-blue-200 disabled:opacity-50"
        >
          {correcting ? '纠错中…' : '✨ 自动纠错'}
        </button>
      </div>
      {correctResult !== null && !correcting && (
        <div
          className={
            'mb-3 text-sm rounded-lg px-3 py-2 ' +
            (correctResult.length > 0
              ? 'bg-green-50 text-green-700'
              : 'text-slate-400')
          }
        >
          {correctResult.length > 0
            ? '已自动更正 ' +
              correctResult.length +
              ' 个单词：' +
              correctResult
                .map((c) => c.original + ' → ' + c.corrected)
                .join('，')
            : '✓ 未发现拼写错误'}
        </div>
      )}
      <ul className="space-y-1 max-h-96 overflow-y-auto border rounded-lg p-2 mb-4 bg-white">
        {items.map((it, idx) => (
          <li
            key={idx}
            className={
              'flex items-center gap-2 py-1 px-2 rounded hover:bg-slate-50 ' +
              (it.selected ? '' : 'opacity-50')
            }
          >
            <input
              type="checkbox"
              checked={it.selected}
              onChange={() => toggle(idx)}
            />
            {editingIdx === idx ? (
              <input
                autoFocus
                value={it.word}
                onChange={(e) => updateWord(idx, e.target.value)}
                onBlur={() => setEditingIdx(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingIdx(null);
                }}
                className="flex-1 px-2 py-0.5 border border-blue-300 rounded"
              />
            ) : (
              <span
                onDoubleClick={() => setEditingIdx(idx)}
                className="flex-1 cursor-text select-none"
              >
                {it.word}
              </span>
            )}
            <button
              onClick={() => setEditingIdx(idx)}
              className="text-xs text-slate-400 hover:text-blue-600"
            >
              编辑
            </button>
            <button
              onClick={() => remove(idx)}
              className="text-xs text-slate-400 hover:text-red-500"
            >
              删除
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-center text-slate-400 py-8">暂无单词</li>
        )}
      </ul>
      <div className="flex gap-2 mb-4">
        <input
          value={newWord}
          onChange={(e) => setNewWord(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addWord();
          }}
          placeholder="手动添加单词，回车确认"
          className="flex-1 px-3 py-1.5 border rounded-lg"
        />
        <button
          onClick={addWord}
          className="px-3 py-1.5 border rounded-lg hover:bg-slate-100"
        >
          添加
        </button>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onBack}
          className="px-4 py-2 border rounded-lg hover:bg-slate-100"
        >
          返回
        </button>
        <button
          onClick={submit}
          className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
        >
          下一步（{selectedCount} 个词）
        </button>
      </div>
    </div>
  );
}
