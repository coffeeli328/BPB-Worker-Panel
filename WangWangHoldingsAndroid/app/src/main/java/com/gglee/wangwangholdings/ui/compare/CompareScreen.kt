package com.gglee.wangwangholdings.ui.compare

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gglee.wangwangholdings.data.CompareBundle
import com.gglee.wangwangholdings.ui.FilterChip
import com.gglee.wangwangholdings.ui.LegendRow
import com.gglee.wangwangholdings.ui.Panel
import com.gglee.wangwangholdings.ui.SectionTitle
import com.gglee.wangwangholdings.ui.TrendChart
import com.gglee.wangwangholdings.ui.theme.Accent
import com.gglee.wangwangholdings.ui.theme.Bg
import com.gglee.wangwangholdings.ui.theme.Line
import com.gglee.wangwangholdings.ui.theme.Muted
import com.gglee.wangwangholdings.ui.theme.TextPrimary
import com.gglee.wangwangholdings.ui.theme.changeColor
import com.gglee.wangwangholdings.util.Format

@Composable
fun CompareScreen(compare: CompareBundle) {
    var range by remember { mutableIntStateOf(60) }
    val stats = remember(range, compare) {
        compare.legend.map { leg ->
            val full = compare.series[leg.key].orEmpty()
            val arr = if (range > 0) full.takeLast(range) else full
            val change = if (arr.size >= 2) {
                (arr.last().value - arr.first().value) / arr.first().value * 100.0
            } else {
                0.0
            }
            leg to change
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 12.dp),
    ) {
        Text(
            buildAnnotatedString {
                append("份额走势")
                withStyle(SpanStyle(color = Accent)) { append("对比") }
            },
            color = TextPrimary,
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
        )
        Text(
            "真实行情日K · 国家队为年报占比加权",
            color = Muted,
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 4.dp, bottom = 12.dp),
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip("近1月", range == 20) { range = 20 }
            FilterChip("近3月", range == 60) { range = 60 }
            FilterChip("全部", range == 0) { range = 0 }
        }

        Spacer(modifier = Modifier.height(12.dp))
        Panel {
            LegendRow(compare.legend)
            Spacer(modifier = Modifier.height(8.dp))
            TrendChart(series = compare.series, legend = compare.legend, take = range, heightDp = 220)
        }

        SectionTitle("区间表现")
        Panel {
            stats.forEachIndexed { idx, (leg, change) ->
                if (idx > 0) HorizontalDivider(color = Line)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(modifier = Modifier.size(8.dp).background(Color(leg.colorArgb), CircleShape))
                        Text(leg.name, color = TextPrimary, fontSize = 14.sp)
                    }
                    Text(Format.pct(change), color = changeColor(change), fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}
