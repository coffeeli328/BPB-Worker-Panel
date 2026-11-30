package com.gglee.wangwangholdings.ui.overview

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gglee.wangwangholdings.data.HoldingsRepository
import com.gglee.wangwangholdings.ui.EntityTag
import com.gglee.wangwangholdings.ui.LegendRow
import com.gglee.wangwangholdings.ui.Panel
import com.gglee.wangwangholdings.ui.SectionTitle
import com.gglee.wangwangholdings.ui.TrendChart
import com.gglee.wangwangholdings.ui.theme.Accent
import com.gglee.wangwangholdings.ui.theme.Bg
import com.gglee.wangwangholdings.ui.theme.Gold
import com.gglee.wangwangholdings.ui.theme.Line
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.TextPrimary
import com.gglee.wangwangholdings.ui.theme.Up
import com.gglee.wangwangholdings.ui.theme.Down
import com.gglee.wangwangholdings.ui.theme.changeColor
import com.gglee.wangwangholdings.util.Format

@Composable
fun OverviewScreen(
    onOpenDetail: (String) -> Unit,
) {
    val overview = remember { HoldingsRepository.overview() }
    val compare = remember { HoldingsRepository.compare() }
    val usedPct = (overview.cash.deployed / overview.cash.totalBudget * 100).toFloat()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Bg, Bg, androidx.compose.ui.graphics.Color(0xFF050B14)),
                ),
            )
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 12.dp),
    ) {
        Text(
            buildAnnotatedString {
                append("汪汪队")
                withStyle(SpanStyle(color = Accent)) { append("持仓跟踪") }
            },
            color = TextPrimary,
            fontSize = 26.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 1.sp,
        )
        Text(
            "国家队 · 汇金 / 证金等宽基 ETF 观察 · 数据截至 ${overview.meta.asOf}",
            color = Muted,
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 6.dp),
        )

        Box(
            modifier = Modifier
                .padding(top = 12.dp)
                .fillMaxWidth()
                .background(Gold.copy(alpha = 0.12f), RoundedCornerShape(8.dp))
                .padding(horizontal = 10.dp, vertical = 8.dp),
        ) {
            Text("当前为演示样例数据；接入年报/季报与 ETF 净申购源后可替换。", color = Gold, fontSize = 11.sp)
        }

        SectionTitle("今日增减仓", "观察层 · 亿")
        Panel {
            Row(modifier = Modifier.fillMaxWidth()) {
                MetricCell("净变动", Format.signed(overview.todayNet), changeColor(overview.todayNet), Modifier.weight(1f))
                MetricCell("增仓", Format.signed(overview.todayBuy), Up, Modifier.weight(1f))
                MetricCell("减仓", Format.signed(overview.todaySell), Down, Modifier.weight(1f))
            }
            overview.todayFlows.forEach { flow ->
                HorizontalDivider(color = Line, modifier = Modifier.padding(top = 8.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenDetail(flow.raw.code) }
                        .padding(vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(flow.raw.name, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium, maxLines = 1)
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(top = 4.dp),
                        ) {
                            EntityTag(flow.entity.shortName, ColorFromArgb(flow.entity.colorArgb))
                            Text(flow.raw.code, color = Muted, fontSize = 11.sp)
                        }
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            "${Format.signed(flow.raw.todayChangeValue)}亿",
                            color = changeColor(flow.raw.todayChangeValue),
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 14.sp,
                        )
                        Text(
                            "${Format.signed(flow.raw.todayChangeShares)}亿份",
                            color = Muted,
                            fontSize = 11.sp,
                        )
                    }
                }
            }
        }

        SectionTitle("筹码与浮盈亏", "情景估算")
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Panel(modifier = Modifier.weight(1f)) {
                Text("剩余现金筹码", color = Muted, fontSize = 11.sp)
                Text(
                    buildAnnotatedString {
                        withStyle(SpanStyle(color = Gold, fontWeight = FontWeight.Bold, fontSize = 22.sp)) {
                            append(Format.yi(overview.cash.remaining))
                        }
                        withStyle(SpanStyle(color = Gold.copy(alpha = 0.8f), fontSize = 12.sp)) { append(" 亿") }
                    },
                    modifier = Modifier.padding(top = 6.dp, bottom = 8.dp),
                )
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .background(TextPrimary.copy(alpha = 0.06f), RoundedCornerShape(3.dp)),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(usedPct / 100f)
                            .height(6.dp)
                            .background(Brush.horizontalGradient(listOf(Accent, Gold)), RoundedCornerShape(3.dp)),
                    )
                }
                Text(
                    "已投放 ${Format.yi(overview.cash.deployed)} / 预算 ${Format.yi(overview.cash.totalBudget)} 亿",
                    color = Muted,
                    fontSize = 11.sp,
                    modifier = Modifier.padding(top = 8.dp),
                )
            }
            Panel(modifier = Modifier.weight(1f)) {
                Text("持仓浮盈亏", color = Muted, fontSize = 11.sp)
                Text(
                    buildAnnotatedString {
                        withStyle(
                            SpanStyle(
                                color = changeColor(overview.totalPnl),
                                fontWeight = FontWeight.Bold,
                                fontSize = 22.sp,
                            ),
                        ) { append(Format.signed(overview.totalPnl)) }
                        withStyle(
                            SpanStyle(color = changeColor(overview.totalPnl).copy(alpha = 0.8f), fontSize = 12.sp),
                        ) { append(" 亿") }
                    },
                    modifier = Modifier.padding(top = 6.dp),
                )
                Text(
                    Format.pct(overview.totalPnlPct),
                    color = changeColor(overview.totalPnl),
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                    modifier = Modifier.padding(top = 4.dp, bottom = 6.dp),
                )
                Text(
                    "总市值 ${Format.yi(overview.totalMv)} 亿 · ${overview.holdingCount} 只",
                    color = Muted,
                    fontSize = 11.sp,
                )
            }
        }

        SectionTitle("份额 vs 指数", "归一化=100")
        Panel {
            LegendRow(compare.legend)
            Spacer(modifier = Modifier.height(8.dp))
            TrendChart(series = compare.series, legend = compare.legend, take = 60, heightDp = 180)
            Text("国家队为宽基持仓份额合计走势", color = Muted, fontSize = 11.sp, modifier = Modifier.padding(top = 8.dp))
        }

        SectionTitle("按跟踪指数")
        Panel {
            overview.indexBreakdown.forEachIndexed { idx, bucket ->
                if (idx > 0) HorizontalDivider(color = Line)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(bucket.index, color = TextPrimary, fontSize = 12.sp, modifier = Modifier.width(72.dp))
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(6.dp)
                            .background(TextPrimary.copy(alpha = 0.06f), RoundedCornerShape(3.dp)),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth((bucket.weight / 100.0).toFloat().coerceIn(0.02f, 1f))
                                .height(6.dp)
                                .background(Accent, RoundedCornerShape(3.dp)),
                        )
                    }
                    Column(horizontalAlignment = Alignment.End, modifier = Modifier.width(88.dp)) {
                        Text("${Format.yi(bucket.mv)}亿", color = TextPrimary, fontSize = 12.sp)
                        Text(Format.signed(bucket.today), color = changeColor(bucket.today), fontSize = 12.sp)
                    }
                }
            }
        }

        Text(
            overview.meta.disclaimer,
            color = Muted,
            fontSize = 11.sp,
            lineHeight = 16.sp,
            modifier = Modifier.padding(top = 20.dp, bottom = 12.dp),
        )
    }
}

@Composable
private fun MetricCell(label: String, value: String, color: androidx.compose.ui.graphics.Color, modifier: Modifier) {
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, color = Muted, fontSize = 11.sp)
        Text(value, color = color, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun ColorFromArgb(argb: Long) = androidx.compose.ui.graphics.Color(argb)
