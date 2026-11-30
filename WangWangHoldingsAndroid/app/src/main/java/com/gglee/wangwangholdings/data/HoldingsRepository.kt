package com.gglee.wangwangholdings.data

object HoldingsRepository {
    val entities = listOf(
        Entity("huijin", "中央汇金", "汇金", 0xFF3ECFBF),
        Entity("huijin_am", "汇金资管", "汇金资管", 0xFF5BD6C8),
        Entity("csfc", "证金公司", "证金", 0xFFD4A84B),
        Entity("guoxin", "国新投资", "国新", 0xFF7B9ED9),
        Entity("chengtong", "诚通投资", "诚通", 0xFFC47A9E),
    )

    private val entityMap = entities.associateBy { it.id }

    val meta = Meta(
        asOf = "2025-11-28",
        source = "年报前十大持有人 + 季报单一投资者份额变动推断 + 宽基 ETF 日净申购观察层",
        disclaimer = "本工具为研究演示，日频「增减仓」为市场观察估算，不代表官方点名交易。",
    )

    val cash = CashPool(
        totalBudget = 2000.0,
        deployed = 1684.5,
        remaining = 315.5,
        note = "情景估算：以公开增持规模与宽基 ETF 净流入推演，非官方披露",
    )

    val holdings = listOf(
        Holding("510300", "华泰柏瑞沪深300ETF", "沪深300", 735.13, 3494.2, 3180.0, 82.76, "huijin", 0.42, 2.0),
        Holding("510310", "易方达沪深300ETF", "沪深300", 558.92, 2545.1, 2310.0, 84.88, "huijin", 0.18, 0.82),
        Holding("510330", "华夏沪深300ETF", "沪深300", 420.28, 2027.4, 1850.0, 88.62, "huijin_am", 0.11, 0.53),
        Holding("159919", "嘉实沪深300ETF", "沪深300", 355.02, 1714.0, 1560.0, 86.97, "huijin_am", 0.08, 0.39),
        Holding("510050", "华夏上证50ETF", "上证50", 487.61, 1514.3, 1420.0, 86.05, "huijin", -0.05, -0.16),
        Holding("510500", "南方中证500ETF", "中证500", 142.18, 1079.2, 980.0, 74.58, "huijin_am", 0.22, 1.67),
        Holding("512100", "南方中证1000ETF", "中证1000", 168.4, 420.6, 390.0, 74.1, "huijin_am", 0.35, 0.87),
        Holding("159915", "易方达创业板ETF", "创业板指", 168.2, 313.6, 298.0, 34.2, "huijin_am", 0.48, 0.9),
        Holding("588080", "易方达科创50ETF", "科创50", 186.5, 176.9, 168.0, 30.1, "huijin_am", 0.15, 0.14),
        Holding("510180", "华安上证180ETF", "上证180", 52.4, 191.3, 185.0, 89.0, "huijin", 0.0, 0.0),
        Holding("159845", "华夏中证1000ETF", "中证1000", 96.3, 240.8, 225.0, 84.0, "huijin_am", 0.12, 0.3),
        Holding("560010", "广发中证1000ETF", "中证1000", 77.9, 194.8, 180.0, 87.0, "huijin_am", 0.09, 0.22),
    )

    val legend = listOf(
        LegendItem("team", "国家队份额", 0xFF3ECFBF),
        LegendItem("cyb", "创业板指", 0xFFD4A84B),
        LegendItem("hs300", "沪深300", 0xFF7B9ED9),
    )

    val series: Map<String, List<SeriesPoint>> by lazy { buildSeries(130) }

    fun enrich(h: Holding): EnrichedHolding {
        val entity = entityMap[h.entityId] ?: Entity(h.entityId, h.entityId, h.entityId, 0xFF888888)
        val pnl = h.marketValue - h.costBasis
        val pnlPct = if (h.costBasis == 0.0) 0.0 else pnl / h.costBasis * 100.0
        return EnrichedHolding(h, entity, pnl, pnlPct)
    }

    fun overview(): Overview {
        val enriched = holdings.map(::enrich)
        val totalMv = enriched.sumOf { it.raw.marketValue }
        val totalCost = enriched.sumOf { it.raw.costBasis }
        val totalPnl = totalMv - totalCost
        val totalPnlPct = if (totalCost == 0.0) 0.0 else totalPnl / totalCost * 100.0
        val todayBuy = enriched.filter { it.raw.todayChangeValue > 0 }.sumOf { it.raw.todayChangeValue }
        val todaySell = enriched.filter { it.raw.todayChangeValue < 0 }.sumOf { it.raw.todayChangeValue }
        val byIndex = linkedMapOf<String, IndexBucket>()
        enriched.forEach { e ->
            val cur = byIndex[e.raw.index]
            if (cur == null) {
                byIndex[e.raw.index] = IndexBucket(e.raw.index, e.raw.marketValue, e.raw.todayChangeValue, 0.0)
            } else {
                byIndex[e.raw.index] = cur.copy(
                    mv = cur.mv + e.raw.marketValue,
                    today = cur.today + e.raw.todayChangeValue,
                )
            }
        }
        val indexBreakdown = byIndex.values
            .sortedByDescending { it.mv }
            .map { it.copy(weight = if (totalMv == 0.0) 0.0 else it.mv / totalMv * 100.0) }
        return Overview(
            meta = meta,
            cash = cash,
            totalMv = totalMv,
            totalPnl = totalPnl,
            totalPnlPct = totalPnlPct,
            todayBuy = todayBuy,
            todaySell = todaySell,
            todayNet = todayBuy + todaySell,
            holdingCount = enriched.size,
            todayFlows = enriched.filter { it.raw.todayChangeShares != 0.0 }
                .sortedByDescending { kotlin.math.abs(it.raw.todayChangeValue) },
            indexBreakdown = indexBreakdown,
            topHoldings = enriched.sortedByDescending { it.raw.marketValue }.take(5),
        )
    }

    fun holdings(filter: String = "all"): List<EnrichedHolding> {
        val all = holdings.map(::enrich)
        val filtered = when (filter) {
            "all" -> all
            "huijin_group" -> all.filter { it.raw.entityId == "huijin" || it.raw.entityId == "huijin_am" }
            else -> all.filter { it.raw.entityId == filter }
        }
        return filtered.sortedByDescending { it.raw.marketValue }
    }

    fun compare(): CompareBundle = CompareBundle(meta, series, legend)

    fun detail(code: String): EnrichedHolding? = holdings.find { it.code == code }?.let(::enrich)

    private fun seeded(seed: Int): () -> Double {
        var s = seed
        return {
            s = (s * 16807) % 2147483647
            (s - 1).toDouble() / 2147483646.0
        }
    }

    private fun buildSeries(days: Int): Map<String, List<SeriesPoint>> {
        val rnd = seeded(42)
        val team = mutableListOf<SeriesPoint>()
        val cyb = mutableListOf<SeriesPoint>()
        val hs300 = mutableListOf<SeriesPoint>()
        var t = 100.0
        var c = 100.0
        var h = 100.0
        val start = java.time.LocalDate.of(2025, 6, 3)
        for (i in 0 until days) {
            val d = start.plusDays(i.toLong())
            if (d.dayOfWeek.value >= 6) continue
            val spike = if (i == 8 || i == 9 || i == 45) 1.8 else 0.0
            t += 0.08 + kotlin.math.sin(i / 11.0) * 0.05 + spike + (rnd() - 0.45) * 0.06
            c += -0.02 + kotlin.math.sin(i / 9.0) * 0.22 + (rnd() - 0.5) * 0.35
            h += 0.01 + kotlin.math.sin(i / 13.0) * 0.12 + (rnd() - 0.5) * 0.2
            val label = "${d.monthValue}/${d.dayOfMonth}"
            team += SeriesPoint(label, String.format("%.2f", t).toDouble())
            cyb += SeriesPoint(label, String.format("%.2f", c).toDouble())
            hs300 += SeriesPoint(label, String.format("%.2f", h).toDouble())
        }
        return mapOf("team" to team, "cyb" to cyb, "hs300" to hs300)
    }
}
