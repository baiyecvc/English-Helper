export default function About() {
  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border p-8 text-center">
        <div className="text-5xl mb-4 select-none">📚</div>
        <h1 className="text-xl font-bold mb-1">语境背单词</h1>
        <p className="text-slate-400 text-sm mb-6">把单词织进文章里，记住不忘</p>

        <div className="space-y-3 text-left bg-slate-50 rounded-xl p-4 mb-6">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-sm">创作者</span>
            <span className="font-medium">DylanT^T</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-sm">联系方式</span>
            <span className="font-medium text-sm">2454429995@qq.com</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-sm">版本号</span>
            <span className="font-medium">v{__APP_VERSION__}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-sm">构建日期</span>
            <span className="font-medium text-sm">{__BUILD_DATE__}</span>
          </div>
        </div>

        <p className="text-xs text-slate-400">感谢使用，祝你背单词顺利 ✨</p>
      </div>
    </div>
  );
}
