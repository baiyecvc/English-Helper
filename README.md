# 语境背单词 App

帮助学生高效记背单词的网页版应用。核心：把要背的单词自动织入连贯文章（语境学习法）。

完整产品方案见 [`../语境背单词App-产品方案.md`](../语境背单词App-产品方案.md)。

## 技术栈

- **前端**：React + Vite + TypeScript + Tailwind CSS + Tesseract.js
- **后端**：Node.js + Express + TypeScript
- **AI**：DeepSeek API（deepseek-chat）
- **认证**：JWT + 邮箱密码（bcrypt）
- **存储**：JSON 文件（server/data，可替换为数据库）

## 目录结构

```
word-app/
├── client/   # 前端 React 应用
└── server/   # 后端 API 服务
```

## 快速开始（正常开发环境）

1. 配置 DeepSeek API Key（编辑 `server/.env`）
   ```
   DEEPSEEK_API_KEY=sk-xxx
   ```

2. 安装依赖
   ```
   pnpm install
   ```

3. 启动开发
   ```
   pnpm dev   # 同时启动前后端
   ```
   - 前端：http://localhost:5173
   - 后端：http://localhost:4000

## 后端单独启动（无需 esbuild，适配受限环境）

```bash
# 编译后端
node node_modules/typescript/lib/tsc.js -p server/tsconfig.json
# 运行后端
cd server && node dist/index.js
```

## 核心流程

输入单词（OCR/手动）→ 确认勾选 → 混入复习词 → 相关性分组 → 生成文章 → 阅读 → 生词本/复习

## 注意事项

- 依赖安装使用 pnpm 的 `hoisted` 模式（Windows 下 node 无法解析 pnpm 默认的符号链接）。
- 前端 Vite 依赖 esbuild 子进程，在受限沙箱（禁止 spawn 子进程）中无法启动，需在正常开发环境运行。
- 后端已改用 tsc 编译 + node 运行，可在受限环境运行。
