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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gglee.wangwangholdings.data.CompareBundle
import com.gglee.wangwangholdings.data.Overview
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
    overview: Overview,
    compare: CompareBundle,
    fetchedAt: String,
    onRefresh: () -> Unit,
    onOpenDetail: (String) -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Bg, Bg, Color(0xFF050B14))))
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
        )
        Text(
            "真实行情 · $fetchedAt",
            color = Muted,
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 6.dp),
        )
        Text(
            "点击刷新",
            color = Accent,
            fontSize = 12.sp,
            modifier = Modifier
                .padding(top = 4.dp)
                .clickable { onRefresh() },
        )

        Box(
            modifier = Modifier
                .padding(top = 12.dp)
                .fillMaxWidth()
                .background(Accent.copy(alpha = 0.12f), RoundedCornerShape(8.dp))
                .padding(horizontal = 10.dp, vertical = 8.dp),
        ) {
            Text("腾讯真实行情 + 年报披露持仓占比；现金筹码公开未披露。", color = Accent, fontSize = 11.sp)
        }

        SectionTitle("今日变动", "${overview.todayMetricLabel} · 亿")
        Panel {
            Row(modifier = Modifier.fillMaxWidth()) {
                MetricCell("净变动", Format.signed(overview.todayNet), changeColor(overview.todayNet), Modifier.weight(1f))
                MetricCell("上涨侧", Format.signed(overview.todayBuy), Up, Modifier.weight(1f))
                MetricCell("下跌侧", Format.signed(overview.todaySell), Down, Modifier.weight(1f))
            }
            overview.todayFlows.forEach { flow ->
                HorizontalDivider(color = Line, modifier = Modifier.padding(top = 8.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenDetail(flow.raw.code) }
                        .padding(vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(flow.raw.name, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium, maxLines = 1)
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(top = 4.dp),
                        ) {
                            EntityTag(flow.entity.shortName, Color(flow.entity.colorArgb))
                            Text(flow.raw.code, color = Muted, fontSize = 11.sp)
                        }
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            "${Format.signed(flow.raw.todayChangeValue)}亿",
                            color = changeColor(flow.raw.todayChangeValue),
                            fontWeight = FontWeight.SemiBold,
                        )
                        Text(Format.yi(flow.raw.marketValue), color = Muted, fontSize = 11.sp)
                    }
                }
            }
        }

        SectionTitle("筹码与浮盈亏")
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Panel(modifier = Modifier.weight(1f)) {
                Text("剩余现金筹码", color = Muted, fontSize = 11.sp)
                Text("未披露", color = Gold, fontWeight = FontWeight.Bold, fontSize = 22.sp, modifier = Modifier.padding(top = 6.dp))
                Text(overview.cash.note, color = Muted, fontSize = 11.sp, modifier = Modifier.padding(top = 8.dp))
            }
            Panel(modifier = Modifier.weight(1f)) {
                Text("持仓浮盈亏", color = Muted, fontSize = 11.sp)
                Text(
                    "${Format.signed(overview.totalPnl)}亿",
                    color = changeColor(overview.totalPnl),
                    fontWeight = FontWeight.Bold,
                    fontSize = 22.sp,
                    modifier = Modifier.padding(top = 6.dp),
                )
                Text(Format.pct(overview.totalPnlPct), color = changeColor(overview.totalPnl), fontWeight = FontWeight.SemiBold)
                Text(
                    "总市值 ${Format.yi(overview.totalMv)} · ${overview.holdingCount} 只",
                    color = Muted,
                    fontSize = 11.sp,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
        }

        SectionTitle("份额市值 vs 指数", "归一化=100")
        Panel {
            LegendRow(compare.legend)
            Spacer(modifier = Modifier.height(8.dp))
            TrendChart(series = compare.series, legend = compare.legend, take = 60, heightDp = 180)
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
                        Text(Format.yi(bucket.mv), color = TextPrimary, fontSize = 12.sp)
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
private fun MetricCell(label: String, value: String, color: Color, modifier: Modifier) {
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, color = Muted, fontSize = 11.sp)
        Text(value, color = color, fontSize = 22.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 4.dp))
    }
}
