package com.gglee.wangwangholdings

import com.gglee.wangwangholdings.data.HoldingsRepository
import com.gglee.wangwangholdings.util.Format
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HoldingsRepositoryTest {
    @Test
    fun formatYi_includesUnitWithoutDoubleYi() {
        assertTrue(Format.yi(315.5).endsWith("亿"))
        assertTrue(Format.yi(13912.2).endsWith("万亿"))
        assertFalse(Format.yi(13912.2).contains("万亿亿"))
    }

    @Test
    fun overview_hasPositiveMarketValueAndFlows() {
        val ov = HoldingsRepository.overview()
        assertTrue(ov.totalMv > 0)
        assertTrue(ov.holdingCount >= 10)
        assertTrue(ov.todayFlows.isNotEmpty())
        assertEquals(ov.todayBuy + ov.todaySell, ov.todayNet, 1e-6)
    }

    @Test
    fun holdings_filterHuijinGroup() {
        val all = HoldingsRepository.holdings("all")
        val group = HoldingsRepository.holdings("huijin_group")
        assertTrue(group.isNotEmpty())
        assertTrue(group.all { it.raw.entityId == "huijin" || it.raw.entityId == "huijin_am" })
        assertTrue(group.size <= all.size)
    }

    @Test
    fun compare_seriesAligned() {
        val cmp = HoldingsRepository.compare()
        val team = cmp.series["team"].orEmpty()
        val cyb = cmp.series["cyb"].orEmpty()
        assertTrue(team.size > 20)
        assertEquals(team.size, cyb.size)
        assertEquals(100.0, team.first().value, 0.2)
    }

    @Test
    fun detail_knownCode() {
        val d = HoldingsRepository.detail("510300")
        assertTrue(d != null)
        assertEquals("华泰柏瑞沪深300ETF", d!!.raw.name)
    }
}
