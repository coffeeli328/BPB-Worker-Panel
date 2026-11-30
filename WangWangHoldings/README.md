# 汪汪队持仓跟踪

微信小程序：追踪 A 股「国家队」（中央汇金、汇金资管、证金、国新、诚通等）在宽基 ETF 上的持仓与变动。

## 功能

- **今日增减仓**：按 ETF 展示观察层净申购/赎回（金额、份额）
- **剩余现金筹码**：情景估算的未投放额度与已投放比例
- **浮盈亏**：持仓市值相对估算成本的浮动盈亏
- **走势对比**：国家队份额合计 vs 创业板指 / 沪深300（归一化）
- **持仓明细**：按主体筛选，下钻单标的份额走势

## 目录

```
WangWangHoldings/
├── app.js / app.json / app.wxss   # 小程序入口
├── pages/                        # 总览 · 持仓 · 对比 · 详情
├── components/trend-chart/       # Canvas 走势图
├── data/mock.js                  # 演示数据
├── utils/api.js                  # 数据接口层（可替换为真实源）
└── preview/                      # 浏览器预览（同款 UI）
```

## Android App（直接安装）

同功能 Android 版：[`WangWangHoldingsAndroid/`](../WangWangHoldingsAndroid/)

- **APK 一键下载**：https://github.com/coffeeli328/BPB-Worker-Panel/releases/download/wangwang-holdings-v1.0.0/WangWangHoldings.apk
- Agent Store：`/cursor/stores/bc-dd965aeb-e33e-4cf7-bd3e-fcd505cec394/media/WangWangHoldings.apk`
- 本机路径：`WangWangHoldingsAndroid/dist/WangWangHoldings.apk`

## 在微信开发者工具中打开

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入本目录 `WangWangHoldings/`
3. AppID 可先用测试号；`project.config.json` 中当前为 `touristappid`
4. 编译预览即可

## 浏览器预览

```bash
cd WangWangHoldings/preview
python3 -m http.server 8765 --bind 127.0.0.1
# 打开 http://127.0.0.1:8765
```

## 数据说明

公开可核验的具名持仓主要来自：

| 口径 | 频率 | 说明 |
|------|------|------|
| 基金年报「前十大持有人」 | 年 | 可确认汇金等主体名称与份额 |
| 基金季报「单一投资者≥20%」 | 季 | 有份额变动，通常不具名，需年报映射推断 |
| 宽基 ETF 日净申购 | 日 | 市场观察层，**不能**直接等同于官方点名交易 |

当前仓库内为**演示样例数据**（结构贴近 2024–2025 年公开报道的汇金宽基持仓规模）。替换真实数据时，只需改 `utils/api.js` / `data/mock.js`，页面无需大改。

## 免责声明

本项目为研究与产品演示，不构成投资建议。日频「增减仓」为估算观察，不代表官方披露的交易明细。
