import { useEffect, useState } from 'react';

const PHRASES = [
  '正在构思文章…',
  '正在认真写作…',
  '正在组织语言…',
  '马上就好…',
];

export default function Loading({ text }: { text?: string }) {
  const [idx, setIdx] = useState(0);
  const [dots, setDots] = useState(0);
  const phrases = text ? [text, ...PHRASES] : PHRASES;

  useEffect(() => {
    const t1 = setInterval(
      () => setIdx((i) => (i + 1) % phrases.length),
      2600
    );
    const t2 = setInterval(() => setDots((d) => (d + 1) % 4), 450);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, [phrases.length]);

  const display = phrases[idx];

  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="relative mb-7">
        <div className="text-4xl select-none">📖</div>
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-blue-500"
              style={{
                animation: 'bounce-dot 1.2s infinite',
                animationDelay: i * 0.18 + 's',
              }}
            />
          ))}
        </div>
      </div>
      <p className="text-slate-600 text-sm font-medium">
        {display}
        {'.'.repeat(dots)}
      </p>
      <p className="text-slate-400 text-xs mt-1.5">AI 正在为你创作，请稍等片刻</p>
    </div>
  );
}
