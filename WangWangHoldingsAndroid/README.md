# 汪汪队持仓跟踪 — Android

Kotlin + Jetpack Compose，与微信小程序 `WangWangHoldings/` 功能对齐的侧载 App。

- **总览**：今日增减仓、剩余现金筹码、浮盈亏、指数结构
- **持仓**：按汇金系 / 证金 / 国新 / 诚通筛选，下钻详情
- **对比**：国家队份额 vs 创业板指 / 沪深300（归一化）
- **演示数据**：结构贴近公开年报披露的汇金宽基 ETF 持仓；日频为观察层估算

## 直接安装 APK（侧载）

```bash
cd WangWangHoldingsAndroid
./gradlew assembleDebug
# 输出：app/build/outputs/apk/debug/app-debug.apk
# 也可复制到：dist/WangWangHoldings.apk
```

1. 把 APK 传到手机  
2. 允许「安装未知应用」  
3. 安装并打开「汪汪队持仓跟踪」

不需要 Google Play。包名：`com.gglee.wangwangholdings`

## 自行构建

要求：JDK 17+、Android SDK 34、cmdline-tools。

```bash
cd WangWangHoldingsAndroid
# local.properties 示例：
# sdk.dir=/path/to/Android/sdk
./gradlew assembleDebug
./gradlew :app:testDebugUnitTest
```

## 与小程序的关系

| 能力 | 小程序 `WangWangHoldings/` | 本 Android App |
|------|---------------------------|----------------|
| 今日增减仓 / 现金 / 浮盈亏 | ✅ | ✅ |
| 持仓筛选与详情 | ✅ | ✅ |
| 份额 vs 指数对比 | ✅ | ✅ |
| 浏览器 preview | ✅ `preview/` | — |

数据模型一致，可替换 `HoldingsRepository` 接入真实源。

## 免责声明

研究与产品演示，不构成投资建议。日频「增减仓」为估算观察，不代表官方披露交易明细。
