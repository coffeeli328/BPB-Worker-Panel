# 汪汪队持仓跟踪 — Android

Kotlin + Jetpack Compose，与微信小程序 `WangWangHoldings/` 功能对齐。**默认真实行情**（腾讯财经 + 年报披露持仓占比），启动即拉取，无需本机 API。

- **总览**：今日市值波动、剩余现金（未披露）、浮盈亏、指数结构
- **持仓**：按汇金系 / 证金 / 国新 / 诚通筛选，下钻详情
- **对比**：占比加权市值 vs 创业板指 / 沪深300（归一化）

## 直接安装 APK（侧载）

预构建 APK（debug 签名，可安装；**v1.1.0 真实行情**）：

- **一键下载（推荐）**：https://github.com/coffeeli328/BPB-Worker-Panel/releases/download/wangwang-holdings-v1.1.0/WangWangHoldings.apk
- 发布页：https://github.com/coffeeli328/BPB-Worker-Panel/releases/tag/wangwang-holdings-v1.1.0
- Agent Store：`/cursor/stores/bc-dd965aeb-e33e-4cf7-bd3e-fcd505cec394/media/WangWangHoldings.apk`
- 本目录：`dist/WangWangHoldings.apk`（构建后生成）

### 安装步骤

1. 用手机浏览器打开上面的「一键下载」链接，或把 `WangWangHoldings.apk` 传到手机
2. 系统设置 → 安全 → 允许「安装未知应用」
3. 打开 APK → 安装 → 打开「汪汪队持仓跟踪」（需联网）

不需要 Google Play。包名：`com.gglee.wangwangholdings`。

## 自行构建

要求：JDK 17+、Android SDK 34、cmdline-tools。

```bash
cd WangWangHoldingsAndroid
./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk dist/WangWangHoldings.apk
```

单元测试：

```bash
./gradlew :app:testDebugUnitTest
```

## 数据口径

| 项 | 说明 |
|----|------|
| 持仓市值 | 年报「前十大持有人」占比 × ETF 当前总市值（腾讯） |
| 今日变动 | 相对昨收的持仓市值波动 |
| 现金 | 公开渠道未披露 → 界面显示「未披露」 |
| 对比曲线 | 占比加权收盘价归一化 vs 指数（新浪 K 线） |

配置：`app/src/main/assets/holdings_config.json`（与小程序 API 同源）。

## 免责声明

研究工具，不构成投资建议。日频「增减仓」为市值波动观察，不代表官方披露交易明细。
