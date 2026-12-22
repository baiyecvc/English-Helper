import type { Article, ReviewQuestion, WordGroup } from '../types.js';

const BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const TIMEOUT_MS = 120000; // 单次请求超时（生成文章可能较慢）
const MAX_RETRIES = 2; // 失败后最多重试 2 次

async function chat(messages: ChatMessage[], jsonMode = false): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new Error('未配置 DEEPSEEK_API_KEY');

  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      // 递增退避：第 2、3 次尝试前等待
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
    try {
      return await chatOnce(key, messages, jsonMode);
    } catch (e) {
      lastError = e as Error;
    }
  }
  throw lastError ?? new Error('DeepSeek 调用失败');
}

async function chatOnce(
  key: string,
  messages: ChatMessage[],
  jsonMode: boolean
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const body: Record<string, unknown> = {
    model: MODEL,
    messages,
    temperature: 0.8,
  };
  if (jsonMode) body.response_format = { type: 'json_object' };

  try {
    const res = await fetch(BASE_URL + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + key,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error('DeepSeek API 错误 ' + res.status + ': ' + text.slice(0, 300));
    }

    const data = (await res.json()) as { choices: { message: { content: string } }[] };
    return data.choices?.[0]?.message?.content ?? '';
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      throw new Error('DeepSeek 请求超时（' + TIMEOUT_MS / 1000 + ' 秒）');
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// 从模型返回文本中稳健地提取 JSON
function parseJson<T>(text: string): T {
  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('模型未返回有效 JSON');
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

// ===== 1. 相关性分组 ======

export async function groupWords(words: string[]): Promise<WordGroup[]> {
  const system = '你是英语教学专家，擅长根据单词的语义相关性进行分组。';
  const user = [
    '请将以下英语单词根据【语义相关性】分组，使每组内的单词主题相关，便于写进同一篇文章。',
    '要求：',
    '1. 每组尽量包含约 15 个单词，但以相关性优先，不强凑数量；',
    '2. 与任何词都不相关的孤立单词，单独成组；',
    '3. 为每组起一个简短的中文主题标签（topic）；',
    '4. 每个单词必须恰好属于一个组，不得遗漏、不得重复。',
    '',
    '单词列表：' + words.join(', '),
    '',
    '请严格返回 JSON，格式：{"groups":[{"topic":"主题","words":["word1","word2"]}]}',
  ].join('\n');

  const text = await chat([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ], true);

  const parsed = parseJson<{ groups: WordGroup[] }>(text);
  return parsed.groups.filter((g) => g.words?.length > 0);
}

// ===== 2. 生成文章（含释义） ======

export interface ArticleOptions {
  scene: string;
  type: string;
  length: string;
}

export async function generateArticle(
  words: string[],
  opts: ArticleOptions
): Promise<Article> {
  const system = '你是英语写作专家，擅长将指定单词自然融入一篇连贯文章。';
  const user = [
    '请用以下英语单词写一篇英语文章，文章必须自然地包含【所有】这些单词，一个都不能遗漏。',
    '',
    '要求：',
    '1. 目标读者：' + opts.scene + '；',
    '2. 文章类型：' + opts.type + '；',
    '3. 长度：约 ' + opts.length + '；',
    '4. 每个目标单词在文中【第一次出现】时，用 **单词** 包裹（Markdown 加粗标记），后续再出现不再加粗；',
    '5. 文章要连贯自然，不能只是生硬堆砌单词。',
    '',
    '单词：' + words.join(', '),
    '',
    '请严格返回 JSON，格式：',
    '{"title":"文章标题","content":"正文（含**加粗**标记）","glossary":{"word":{"phonetic":"音标","meaning":"中文释义","example":"文中该词的例句"}}}',
    '',
    '注意：',
    '1. glossary 必须包含【每一个】目标单词，key 与单词原文一致（保持原形）；',
    '2. meaning 只给出该词在【本文语境】中最准确的一个中文释义（一词多义时不要罗列多个义项）；',
    '3. phonetic 用国际音标，example 取该词在文中的原句。',
  ].join('\n');

  const text = await chat([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ], true);

  const parsed = parseJson<Article>(text);
  if (!parsed.title || !parsed.content) {
    throw new Error('文章生成结果不完整');
  }
  return parsed;
}

// ===== 3. 生成复习题（4 选 1） ======

export async function generateReview(
  words: string[]
): Promise<ReviewQuestion[]> {
  const system = '你是英语教学专家，擅长为单词设计语境选择题。';
  const user = [
    '请为以下英语单词设计选择题，考察单词在语境中的中文含义。',
    '',
    '要求：',
    '1. 为每个单词造一个自然的英语例句（sentence）；',
    '2. 每题 4 个选项（options），1 个正确、3 个干扰；',
    '3. 干扰项应来自：该单词的其他义项，或其他单词的中文释义；',
    '4. answer 为正确选项的下标（0-3）；',
    '5. explanation 为该词在句中含义的简要说明。',
    '',
    '单词：' + words.join(', '),
    '',
    '请严格返回 JSON，格式：',
    '{"questions":[{"word":"单词","phonetic":"音标","sentence":"例句","options":["A","B","C","D"],"answer":0,"explanation":"说明"}]}',
  ].join('\n');

  const text = await chat([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ], true);

  const parsed = parseJson<{ questions: ReviewQuestion[] }>(text);
  return parsed.questions.filter(
    (q) => q.word && q.options?.length === 4 && typeof q.answer === 'number'
  );
}

// ===== 4. 拼写纠错 ======

export interface Correction {
  original: string;
  corrected: string;
}

export async function correctWords(words: string[]): Promise<Correction[]> {
  const system = '你是英语拼写检查专家，擅长识别并纠正拼写错误的单词。';
  const user = [
    '请检查以下英语单词的拼写，找出拼写错误的单词并给出正确拼写。',
    '',
    '要求：',
    '1. 只纠正明显拼写错误（如 recieve 改为 receive、tommorow 改为 tomorrow）；',
    '2. 拼写正确的单词不要改动、不要出现在结果中；',
    '3. 保持单词原形，不要变形（不加复数、不加时态）；',
    '4. 忽略明显不是英文单词的噪声（纯数字、符号等）。',
    '',
    '单词：' + words.join(', '),
    '',
    '请严格返回 JSON，格式：{"corrections":[{"original":"错误拼写","corrected":"正确拼写"}]}',
    '只返回需要纠正的单词，正确的单词不要返回。',
  ].join('\n');

  const text = await chat([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ], true);

  const parsed = parseJson<{ corrections: Correction[] }>(text);
  return parsed.corrections.filter(
    (c) =>
      c.original &&
      c.corrected &&
      c.original.trim().toLowerCase() !== c.corrected.trim().toLowerCase()
  );
}
