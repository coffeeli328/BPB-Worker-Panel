# 汪汪队持仓跟踪

微信小程序：追踪 A 股「国家队」（中央汇金、汇金资管等）在宽基 ETF 上的持仓与变动。

## 真实行情

默认走实时数据（腾讯行情 + 年报披露持仓占比）：

```bash
cd WangWangHoldings/api
python3 server.py   # http://127.0.0.1:8787/api/overview
```

- 市值 = 年报占比 × ETF 当前总市值  
- 今日变动 = 相对昨收的持仓市值波动  
- 剩余现金 = 公开未披露（不再使用演示数字）  
- 微信开发者工具需勾选「不校验合法域名」，或把 `utils/config.js` 的 `apiBase` 改成你的 HTTPS 地址  

Android App 内置同一套配置，启动时直连腾讯行情，无需本机 API。

## 功能

- **今日变动**：真实行情下的持仓市值波动
- **剩余现金筹码**：公开渠道未披露时显示「未披露」
- **浮盈亏**：持仓市值相对年报时点成本估算
- **走势对比**：占比加权市值 vs 创业板指 / 沪深300
- **持仓明细**：按主体筛选，下钻单标的

## 目录

```
WangWangHoldings/
├── app.js / app.json / app.wxss   # 小程序入口
├── pages/                        # 总览 · 持仓 · 对比 · 详情
├── components/trend-chart/       # Canvas 走势图
├── api/                          # 真实行情服务（腾讯 + 年报占比）
├── utils/api.js                  # 小程序数据层（默认 useLive）
└── preview/                      # 浏览器预览（拉本机 API）
```

## Android App（直接安装）

同功能 Android 版：[`WangWangHoldingsAndroid/`](../WangWangHoldingsAndroid/)

- **APK 一键下载**：https://github.com/coffeeli328/BPB-Worker-Panel/releases/download/wangwang-holdings-v1.1.0/WangWangHoldings.apk
- Agent Store：`/cursor/stores/bc-dd965aeb-e33e-4cf7-bd3e-fcd505cec394/media/WangWangHoldings.apk`
- 本机路径：`WangWangHoldingsAndroid/dist/WangWangHoldings.apk`

## 在微信开发者工具中打开

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入本目录 `WangWangHoldings/`
3. 先启动 `api/server.py`，或改 `utils/config.js` 的 `apiBase`
4. AppID 可先用测试号；勾选「不校验合法域名」后编译预览

## 浏览器预览

```bash
# 终端 1：行情 API
cd WangWangHoldings/api && python3 server.py

# 终端 2：预览页
cd WangWangHoldings/preview
python3 -m http.server 8765 --bind 127.0.0.1
# 打开 http://127.0.0.1:8765
```

## 数据说明

公开可核验的具名持仓主要来自：

| 口径 | 频率 | 说明 |
|------|------|------|
| 基金年报「前十大持有人」 | 年 | 可确认汇金等主体名称与份额占比 |
| 腾讯财经实时行情 | 实时 | ETF 价、昨收、总市值；持仓市值 = 占比 × 总市值 |
| 宽基 ETF 日净申购 | 日 | 市场观察层，**不能**直接等同于官方点名交易 |

现金筹码无公开实时披露，界面显示「未披露」，不做情景假设。

## 免责声明

本项目为研究工具，不构成投资建议。日频「增减仓 / 今日变动」为市值波动观察，不代表官方披露的交易明细。
