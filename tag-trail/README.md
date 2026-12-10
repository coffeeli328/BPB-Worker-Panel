# 寻迹

记录 Apple「查找」里别人分享的 iPhone 位置，拼成可回看的轨迹。

Apple 不提供查找位置的公开接口，「查找」本身也几乎不保留历史。

## 用法

- **手动**：在「查找」看到对方当前位置后，点地图或粘贴坐标记一笔。
- **自动**：网页读不到「查找」。在网页生成上报令牌，于本机用 `helpers/auto-report.mjs` 定时把坐标 POST 到 `/api/ingest`（可监视 `location.json`）。

## 本地开发

```bash
npm install
npm run dev
```

打开 http://127.0.0.1:3000 。本地用 PGlite，数据在 `.pglite/`。
