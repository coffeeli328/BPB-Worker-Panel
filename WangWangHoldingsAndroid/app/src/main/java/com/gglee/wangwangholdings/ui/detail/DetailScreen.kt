package com.gglee.wangwangholdings.ui.detail

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gglee.wangwangholdings.data.Overview
import com.gglee.wangwangholdings.ui.EntityTag
import com.gglee.wangwangholdings.ui.Panel
import com.gglee.wangwangholdings.ui.SectionTitle
import com.gglee.wangwangholdings.ui.theme.Bg
import com.gglee.wangwangholdings.ui.theme.Line
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.TextPrimary
import com.gglee.wangwangholdings.ui.theme.changeColor
import com.gglee.wangwangholdings.util.Format

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DetailScreen(
    code: String,
    overview: Overview,
    onBack: () -> Unit,
) {
    val holding = remember(code, overview) { overview.holdings.find { it.raw.code == code } }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg),
    ) {
        TopAppBar(
            title = { Text(holding?.raw?.name ?: "标的详情", maxLines = 1) },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "返回")
                }
            },
            colors = TopAppBarDefaults.topAppBarColors(
                containerColor = Bg,
                titleContentColor = TextPrimary,
                navigationIconContentColor = TextPrimary,
            ),
        )

        if (holding == null) {
            Text("未找到该标的", color = Muted, modifier = Modifier.padding(24.dp))
            return
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp, vertical = 8.dp),
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                EntityTag(holding.entity.shortName, Color(holding.entity.colorArgb))
                Text(holding.raw.code, color = Muted, fontSize = 12.sp)
                Text("跟踪 ${holding.raw.index}", color = Muted, fontSize = 12.sp)
            }

            Spacer(modifier = Modifier.height(12.dp))
            Panel {
                Row(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.weight(1.2f)) {
                        Text("持仓市值", color = Muted, fontSize = 11.sp)
                        Text(
                            Format.yi(holding.raw.marketValue),
                            color = TextPrimary,
                            fontSize = 28.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(top = 6.dp),
                        )
                    }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Column {
                            Text("浮盈亏", color = Muted, fontSize = 11.sp)
                            Text("${Format.signed(holding.pnl)}亿", color = changeColor(holding.pnl), fontWeight = FontWeight.SemiBold)
                        }
                        Column {
                            Text("收益率", color = Muted, fontSize = 11.sp)
                            Text(Format.pct(holding.pnlPct), color = changeColor(holding.pnl), fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            SectionTitle("今日变动（相对昨收）")
            Panel {
                Row(modifier = Modifier.fillMaxWidth()) {
                    Cell("市值", "${Format.signed(holding.raw.todayChangeValue)}亿", changeColor(holding.raw.todayChangeValue), Modifier.weight(1f))
                    Cell("占基金", "${holding.raw.pctOfFund}%", TextPrimary, Modifier.weight(1f))
                    Cell("份额", "${String.format("%.2f", holding.raw.shares)}亿份", TextPrimary, Modifier.weight(1f))
                }
            }

            SectionTitle("持仓快照")
            Panel {
                SnapRow("持有份额", "${String.format("%.2f", holding.raw.shares)}亿份")
                HorizontalDivider(color = Line)
                SnapRow("估算成本", Format.yi(holding.raw.costBasis))
                HorizontalDivider(color = Line)
                SnapRow("所属主体", holding.entity.name)
                HorizontalDivider(color = Line)
                SnapRow("数据口径", "年报占比 × 实时总市值")
            }
            Spacer(modifier = Modifier.height(24.dp))
        }
    }
}

@Composable
private fun Cell(label: String, value: String, color: Color, modifier: Modifier) {
    Column(modifier = modifier) {
        Text(label, color = Muted, fontSize = 10.sp)
        Text(value, color = color, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun SnapRow(label: String, value: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(label, color = Muted, fontSize = 13.sp)
        Text(value, color = TextPrimary, fontSize = 13.sp)
    }
}
