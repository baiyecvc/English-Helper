import { useState, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { createWorker, PSM } from 'tesseract.js';
import WordConfirm from '../components/WordConfirm';
import GroupEditor from '../components/GroupEditor';
import ArticleView from '../components/ArticleView';
import Loading from '../components/Loading';
import Quote from '../components/Quote';
import { wordsApi, articlesApi, vocabApi } from '../api/client';
import type { WordGroup, ArticleGroup } from '../api/types';

type Step = 'input' | 'confirm' | 'group' | 'result' | 'done';

interface Settings {
  scene: string;
  type: string;
  length: string;
}

function parseWords(text: string): string[] {
  // 把非英文字母的字符（音标符号、词性点、中文、数字、标点等）全部替换成空格
  const tokens = text.replace(/[^a-zA-Z]+/g, ' ').split(' ');
  const result: string[] = [];
  const seen = new Set<string>();
  for (const t of tokens) {
    const w = t.trim();
    // 过滤单个字母
    if (w.length <= 1) continue;
    if (w && !seen.has(w.toLowerCase())) {
      seen.add(w.toLowerCase());
      result.push(w);
    }
  }
  return result;
}

export default function Home() {
  const [step, setStep] = useState<Step>('input');
  const [text, setText] = useState('');
  const [rawWords, setRawWords] = useState<string[]>([]);
  const [reviewWords, setReviewWords] = useState<string[]>([]);
  const [groups, setGroups] = useState<WordGroup[]>([]);
  const [articleGroup, setArticleGroup] = useState<ArticleGroup | null>(null);
  const [lastSettings, setLastSettings] = useState<Settings>({
    scene: '高考',
    type: '故事',
    length: '中(600词)',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [doneWords, setDoneWords] = useState<Record<string, boolean>>({});
  const [loadingText, setLoadingText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function submitText() {
    const words = parseWords(text);
    if (words.length === 0) {
      setError('请先输入或上传单词');
      return;
    }
    setError('');
    setRawWords(words);
    setStep('confirm');
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    setError('');
    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      worker = await createWorker('eng');
      // 单列文本模式：适合"每行一个单词"的单词表，减少噪声
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_COLUMN,
      });
      const { data } = await worker.recognize(file);
      const words = parseWords(data.text);
      if (words.length === 0) {
        setError('未识别到单词，请调整图片后重试');
        return;
      }
      setRawWords(words);
      setStep('confirm');
    } catch (err) {
      setError('OCR 识别失败：' + (err as Error).message);
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          /* ignore */
        }
      }
      setOcrLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onConfirm(selected: string[]) {
    setLoading(true);
    setLoadingText('正在分析单词相关性分组…');
    setError('');
    try {
      const res = await wordsApi.prepare(selected);
      setReviewWords(res.reviewWords);
      setGroups(res.groups);
      setStep('group');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function onGenerate(g: WordGroup[], settings: Settings) {
    setLoading(true);
    setLoadingText(
      g.length > 1
        ? '正在生成 ' + g.length + ' 篇文章，请稍候…'
        : '正在生成文章，请稍候…'
    );
    setError('');
    setLastSettings(settings);
    try {
      const group = await articlesApi.generate({
        groups: g,
        reviewWords,
        scene: settings.scene,
        type: settings.type,
        length: settings.length,
      });
      setArticleGroup(group);
      setStep('result');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function startDone() {
    const init: Record<string, boolean> = {};
    for (const w of articleGroup?.words ?? []) {
      init[w] = false;
    }
    setDoneWords(init);
    setStep('done');
  }

  async function finishDone() {
    const selected = Object.keys(doneWords).filter((w) => doneWords[w]);
    if (selected.length > 0) {
      try {
        await vocabApi.add(selected);
      } catch {
        /* ignore */
      }
    }
    setStep('input');
    setText('');
    setRawWords([]);
    setReviewWords([]);
    setGroups([]);
    setArticleGroup(null);
    setDoneWords({});
  }

  return (
    <div>
      {error && (
        <div className="mb-4 bg-red-50 text-red-600 text-sm rounded-lg px-4 py-2">
          {error}
        </div>
      )}

      {loading && <Loading text={loadingText} />}

      {step === 'input' && (
        <div>
          <Quote />
          <h2 className="text-lg font-semibold mb-1">输入要背的单词</h2>
          <p className="text-sm text-slate-500 mb-4">
            拍照上传单词表，或手动粘贴单词（用空格、逗号、换行分隔）
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'例如：\nabandon\nability\nabsent\naccess'}
            rows={8}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
              id="ocr-file"
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={ocrLoading}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              {ocrLoading ? '识别中…' : '拍照上传单词表'}
            </button>
            <button
              onClick={submitText}
              className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              下一步
            </button>
          </div>
        </div>
      )}

      {step === 'confirm' && (
        <WordConfirm
          words={rawWords}
          onConfirm={onConfirm}
          onBack={() => {
            setStep('input');
          }}
        />
      )}

      {step === 'group' && (
        <GroupEditor
          groups={groups}
          reviewWords={reviewWords}
          loading={loading}
          onGenerate={onGenerate}
        />
      )}

      {step === 'result' && articleGroup && (
        <div>
          {articleGroup.failures && articleGroup.failures.length > 0 && (
            <div className="mb-4 bg-amber-50 text-amber-700 text-sm rounded-lg px-4 py-3">
              <p className="font-medium mb-1">
                有 {articleGroup.failures.length} 组生成失败
              </p>
              {articleGroup.failures.map((f, i) => (
                <p key={i} className="text-amber-600">
                  「{f.topic}」{f.words.join('、')}：{f.error}
                </p>
              ))}
              <p className="mt-1 text-amber-600">可点击下方「重新生成」重试</p>
            </div>
          )}
          <div className="space-y-8">
            {articleGroup.articles.map((a, i) => (
              <div key={i} className="bg-white rounded-xl border p-6">
                <ArticleView article={a} reviewWords={reviewWords} />
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => onGenerate(groups, lastSettings)}
              disabled={loading}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              重新生成
            </button>
            <button
              onClick={() => setStep('group')}
              className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-100"
            >
              返回调整
            </button>
            <button
              onClick={startDone}
              className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
            >
              完成学习
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div>
          <h2 className="text-lg font-semibold mb-1">本次学习完成</h2>
          <p className="text-sm text-slate-500 mb-4">
            勾选要加入生词本的单词（下次生成时可能随机混入巩固）
          </p>
          <ul className="space-y-1 max-h-96 overflow-y-auto border rounded-lg p-2 mb-4 bg-white">
            {Object.keys(doneWords).map((w) => (
              <li key={w} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={doneWords[w]}
                  onChange={() =>
                    setDoneWords((prev) => ({ ...prev, [w]: !prev[w] }))
                  }
                />
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <button
            onClick={finishDone}
            className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            完成
          </button>
        </div>
      )}
    </div>
  );
}
