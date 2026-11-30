package com.gglee.wangwangholdings.ui.holdings

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gglee.wangwangholdings.data.HoldingsRepository
import com.gglee.wangwangholdings.ui.EntityTag
import com.gglee.wangwangholdings.ui.FilterChip
import com.gglee.wangwangholdings.ui.Panel
import com.gglee.wangwangholdings.ui.theme.Bg
import com.gglee.wangwangholdings.ui.theme.Line
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.TextPrimary
import com.gglee.wangwangholdings.ui.theme.changeColor
import com.gglee.wangwangholdings.util.Format

@Composable
fun HoldingsScreen(onOpenDetail: (String) -> Unit) {
    var filter by remember { mutableStateOf("all") }
    val list = remember(filter) { HoldingsRepository.holdings(filter) }
    val total = list.sumOf { it.raw.marketValue }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 12.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilterChip("全部", filter == "all") { filter = "all" }
            FilterChip("汇金系", filter == "huijin_group") { filter = "huijin_group" }
            FilterChip("证金", filter == "csfc") { filter = "csfc" }
            FilterChip("国新", filter == "guoxin") { filter = "guoxin" }
            FilterChip("诚通", filter == "chengtong") { filter = "chengtong" }
        }

        Text(
            "共 ${list.size} 只 · 市值合计 ${Format.yi(total)} 亿",
            color = Muted,
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 12.dp, bottom = 10.dp),
        )

        if (list.isEmpty()) {
            Panel {
                Text(
                    "该主体暂无演示持仓数据",
                    color = Muted,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 28.dp),
                )
            }
        } else {
            list.forEach { item ->
                Panel(
                    modifier = Modifier
                        .padding(bottom = 10.dp)
                        .clickable { onOpenDetail(item.raw.code) },
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.raw.name, color = TextPrimary, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1)
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(top = 6.dp),
                            ) {
                                EntityTag(item.entity.shortName, Color(item.entity.colorArgb))
                                Text(item.raw.code, color = Muted, fontSize = 11.sp)
                                Text(item.raw.index, color = Muted, fontSize = 11.sp)
                            }
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("${Format.yi(item.raw.marketValue)}亿", color = TextPrimary, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text(
                                "${Format.signed(item.pnl)} · ${Format.pct(item.pnlPct)}",
                                color = changeColor(item.pnl),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(top = 4.dp),
                            )
                        }
                    }
                    HorizontalDivider(color = Line, modifier = Modifier.padding(vertical = 12.dp))
                    Row(modifier = Modifier.fillMaxWidth()) {
                        Metric("持仓份额", "${String.format("%.2f", item.raw.shares)}亿份", Modifier.weight(1f))
                        Metric("占基金", "${item.raw.pctOfFund}%", Modifier.weight(1f))
                        Metric(
                            "今日",
                            "${Format.signed(item.raw.todayChangeValue)}亿",
                            Modifier.weight(1f),
                            changeColor(item.raw.todayChangeValue),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Metric(label: String, value: String, modifier: Modifier, color: Color = TextPrimary) {
    Column(modifier = modifier) {
        Text(label, color = Muted, fontSize = 10.sp)
        Text(value, color = color, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, modifier = Modifier.padding(top = 3.dp))
    }
}
