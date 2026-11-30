package com.gglee.wangwangholdings.util

import java.util.Locale
import kotlin.math.abs

object Format {
    fun yi(n: Double, digits: Int = 2): String {
        val abs = abs(n)
        val sign = if (n < 0) "-" else ""
        return if (abs >= 10000) {
            String.format(Locale.CHINA, "%s%.2f万亿", sign, abs / 10000.0)
        } else {
            String.format(Locale.CHINA, "%s%.${digits}f", sign, abs)
        }
    }

    fun signed(n: Double, digits: Int = 2): String {
        val prefix = if (n > 0) "+" else ""
        return prefix + String.format(Locale.CHINA, "%.${digits}f", n)
    }

    fun pct(n: Double, digits: Int = 2): String {
        val prefix = if (n > 0) "+" else ""
        return prefix + String.format(Locale.CHINA, "%.${digits}f%%", n)
    }
}
