// 生产环境通过 VITE_API_BASE_URL 指向后端，本地开发用 /api（走 vite 代理）
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(API_BASE + path, { ...options, headers });
  if (!res.ok) {
    let msg = '请求失败';
    try {
      const data = await res.json();
      msg = data.error || msg;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

import type {
  WordGroup,
  ArticleGroup,
  VocabWord,
  ReviewQuestion,
} from './types';

export const authApi = {
  register: (email: string, password: string) =>
    api<{ token: string; email: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    api<{ token: string; email: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

export const wordsApi = {
  prepare: (words: string[]) =>
    api<{ reviewWords: string[]; groups: WordGroup[] }>('/words/prepare', {
      method: 'POST',
      body: JSON.stringify({ words }),
    }),
  correct: (words: string[]) =>
    api<{
      words: string[];
      removed: string[];
      corrected: { original: string; corrected: string }[];
    }>('/words/correct', {
      method: 'POST',
      body: JSON.stringify({ words }),
    }),
};

export const articlesApi = {
  generate: (payload: {
    groups: WordGroup[];
    reviewWords: string[];
    scene: string;
    type: string;
    length: string;
  }) =>
    api<ArticleGroup>('/articles/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const vocabApi = {
  list: () => api<VocabWord[]>('/vocab'),
  add: (words: string[]) =>
    api<VocabWord[]>('/vocab', {
      method: 'POST',
      body: JSON.stringify({ words }),
    }),
  remove: (word: string) =>
    api<VocabWord[]>('/vocab/' + encodeURIComponent(word), { method: 'DELETE' }),
};

export const reviewApi = {
  generate: (words: string[]) =>
    api<{ questions: ReviewQuestion[] }>('/review/generate', {
      method: 'POST',
      body: JSON.stringify({ words }),
    }),
};

export const historyApi = {
  list: () => api<ArticleGroup[]>('/history'),
};
