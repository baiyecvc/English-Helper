import { useState } from 'react';

const QUOTES = [
  { en: "The best way to predict the future is to create it.", zh: "预测未来最好的方式，就是去创造它。" },
  { en: "Rome wasn't built in a day.", zh: "罗马不是一天建成的。" },
  { en: "Practice makes perfect.", zh: "熟能生巧。" },
  { en: "Every expert was once a beginner.", zh: "每个专家都曾是初学者。" },
  { en: "A little progress each day adds up to big results.", zh: "每天进步一点点，积少成多。" },
  { en: "The secret of getting ahead is getting started.", zh: "领先的秘诀，就是开始行动。" },
  { en: "Success is the sum of small efforts repeated daily.", zh: "成功，是每天重复的小努力的总和。" },
  { en: "Believe you can and you're halfway there.", zh: "相信自己能做到，你就成功了一半。" },
  { en: "Don't watch the clock; do what it does. Keep going.", zh: "别盯着时钟看，像它一样继续前进。" },
  { en: "Little by little, one travels far.", zh: "积跬步，以至千里。" },
  { en: "Learning never exhausts the mind.", zh: "学习永远不会让头脑疲惫。" },
  { en: "Your only limit is your mind.", zh: "唯一的限制，是你的思维。" },
  { en: "Words are the beginning of all knowledge.", zh: "单词，是一切知识的开端。" },
  { en: "Today's words are tomorrow's confidence.", zh: "今天的单词，就是明天的自信。" },
  { en: "A journey of a thousand miles begins with a single step.", zh: "千里之行，始于足下。" },
];

export default function Quote() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const quote = QUOTES[idx];

  function refresh() {
    setIdx((prev) => {
      let next = prev;
      while (next === prev) {
        next = Math.floor(Math.random() * QUOTES.length);
      }
      return next;
    });
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl px-4 py-3 mb-4 relative">
      <div className="flex items-start gap-2">
        <span className="text-lg mt-0.5 select-none">💬</span>
        <div className="flex-1">
          <p className="text-slate-700 font-medium leading-relaxed">{quote.en}</p>
          <p className="text-slate-500 text-sm mt-1 leading-relaxed">{quote.zh}</p>
        </div>
        <button
          onClick={refresh}
          className="text-xs text-blue-500 hover:text-blue-600 shrink-0 mt-0.5"
          title="换一句"
        >
          🔄
        </button>
      </div>
    </div>
  );
}
