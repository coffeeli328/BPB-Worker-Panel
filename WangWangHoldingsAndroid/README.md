# 汪汪队持仓跟踪 — Android

Kotlin + Jetpack Compose，与微信小程序 `WangWangHoldings/` 功能对齐的侧载 App。

- **总览**：今日增减仓、剩余现金筹码、浮盈亏、指数结构
- **持仓**：按汇金系 / 证金 / 国新 / 诚通筛选，下钻详情
- **对比**：国家队份额 vs 创业板指 / 沪深300（归一化）
- **演示数据**：结构贴近公开年报披露的汇金宽基 ETF 持仓；日频为观察层估算

## 直接安装 APK（侧载）

预构建 APK（debug 签名，可安装；**v1.0.0**）：

- **一键下载（推荐）**：https://github.com/coffeeli328/BPB-Worker-Panel/releases/download/wangwang-holdings-v1.0.0/WangWangHoldings.apk
- 发布页：https://github.com/coffeeli328/BPB-Worker-Panel/releases/tag/wangwang-holdings-v1.0.0
- Agent Store：`/cursor/stores/bc-dd965aeb-e33e-4cf7-bd3e-fcd505cec394/media/WangWangHoldings.apk`
- 本目录：`dist/WangWangHoldings.apk`（构建后生成）

### 安装步骤

1. 用手机浏览器打开上面的「一键下载」链接，或把 `WangWangHoldings.apk` 传到手机（文件管理 / 网盘 / USB）
2. 系统设置 → 安全 → 允许「安装未知应用」/ 对应文件管理器的安装权限
3. 打开 APK → 安装 → 打开「汪汪队持仓跟踪」
4. 若提示「未知来源」被拦截，在弹窗中允许该来源后重试

不需要 Google Play。包名：`com.gglee.wangwangholdings`。卸载后重新安装即可升级。

## 自行构建

要求：JDK 17+、Android SDK 34、cmdline-tools。

```bash
cd WangWangHoldingsAndroid
# 复制 local.properties.example → local.properties，填 sdk.dir
./gradlew assembleDebug
# 输出：app/build/outputs/apk/debug/app-debug.apk
cp app/build/outputs/apk/debug/app-debug.apk dist/WangWangHoldings.apk
```

单元测试：

```bash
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
