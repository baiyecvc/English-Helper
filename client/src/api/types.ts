export interface ArticleGlossary {
  phonetic: string;
  meaning: string;
  example: string;
}

export interface Article {
  title: string;
  content: string;
  targetWords: string[];
  glossary: Record<string, ArticleGlossary>;
}

export interface ArticleFailure {
  topic: string;
  words: string[];
  error: string;
}

export interface ArticleGroup {
  id: string;
  createdAt: number;
  words: string[];
  reviewWords: string[];
  scene: string;
  type: string;
  length: string;
  articles: Article[];
  failures?: ArticleFailure[];
}

export interface VocabWord {
  word: string;
  addedAt: number;
}

export interface ReviewQuestion {
  word: string;
  phonetic: string;
  sentence: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface WordGroup {
  topic: string;
  words: string[];
}
