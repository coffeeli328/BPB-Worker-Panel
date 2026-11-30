package com.gglee.wangwangholdings.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.unit.dp
import com.gglee.wangwangholdings.data.LegendItem
import com.gglee.wangwangholdings.data.SeriesPoint
import com.gglee.wangwangholdings.ui.theme.Muted

@Composable
fun TrendChart(
    series: Map<String, List<SeriesPoint>>,
    legend: List<LegendItem>,
    take: Int = 60,
    modifier: Modifier = Modifier,
    heightDp: Int = 180,
) {
    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(heightDp.dp),
    ) {
        val padL = 36.dp.toPx()
        val padR = 18.dp.toPx()
        val padT = 12.dp.toPx()
        val padB = 24.dp.toPx()
        val plotW = size.width - padL - padR
        val plotH = size.height - padT - padB

        val sliced = legend.associate { item ->
            val full = series[item.key].orEmpty()
            item.key to if (take > 0) full.takeLast(take) else full
        }
        var min = Double.POSITIVE_INFINITY
        var max = Double.NEGATIVE_INFINITY
        sliced.values.forEach { pts ->
            pts.forEach {
                min = minOf(min, it.value)
                max = maxOf(max, it.value)
            }
        }
        if (!min.isFinite() || !max.isFinite()) return@Canvas
        val span = (max - min).coerceAtLeast(1.0)
        min -= span * 0.08
        max += span * 0.08

        val sample = sliced[legend.firstOrNull()?.key].orEmpty()
        val n = sample.size
        if (n < 2) return@Canvas

        val labelPaint = android.graphics.Paint().apply {
            color = android.graphics.Color.parseColor("#8AA0B8")
            textSize = 10.dp.toPx()
            isAntiAlias = true
        }

        for (i in 0..4) {
            val y = padT + plotH * i / 4f
            drawLine(
                color = Color(0x267896B4),
                start = Offset(padL, y),
                end = Offset(size.width - padR, y),
                strokeWidth = 1f,
            )
            val value = max - (max - min) * i / 4.0
            labelPaint.textAlign = android.graphics.Paint.Align.RIGHT
            drawContext.canvas.nativeCanvas.drawText(
                value.toInt().toString(),
                padL - 6.dp.toPx(),
                y + 3.dp.toPx(),
                labelPaint,
            )
        }

        legend.forEach { item ->
            val pts = sliced[item.key].orEmpty()
            if (pts.size < 2) return@forEach
            val path = Path()
            pts.forEachIndexed { i, p ->
                val x = padL + plotW * i / (n - 1)
                val y = padT + plotH * (1f - ((p.value - min) / (max - min)).toFloat())
                if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            drawPath(
                path = path,
                color = Color(item.colorArgb),
                style = Stroke(width = 2.5.dp.toPx(), cap = StrokeCap.Round),
            )
        }

        labelPaint.textAlign = android.graphics.Paint.Align.CENTER
        listOf(0, n / 2, n - 1).forEach { i ->
            val x = padL + plotW * i / (n - 1)
            drawContext.canvas.nativeCanvas.drawText(
                sample[i].date,
                x,
                size.height - 4.dp.toPx(),
                labelPaint,
            )
        }
    }
}

@Composable
fun LegendRow(legend: List<LegendItem>, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        legend.forEach { item ->
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .background(Color(item.colorArgb), CircleShape),
                )
                Text(
                    text = item.name,
                    color = Muted,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}
