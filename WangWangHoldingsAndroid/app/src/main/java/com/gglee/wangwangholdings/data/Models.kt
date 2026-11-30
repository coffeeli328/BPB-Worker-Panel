package com.gglee.wangwangholdings.data

data class Entity(
    val id: String,
    val name: String,
    val shortName: String,
    val colorArgb: Long,
)

data class Holding(
    val code: String,
    val name: String,
    val index: String,
    val shares: Double,
    val marketValue: Double,
    val costBasis: Double,
    val pctOfFund: Double,
    val entityId: String,
    val todayChangeShares: Double,
    val todayChangeValue: Double,
)

data class CashPool(
    val totalBudget: Double,
    val deployed: Double,
    val remaining: Double,
    val note: String,
)

data class SeriesPoint(
    val date: String,
    val value: Double,
)

data class Meta(
    val asOf: String,
    val source: String,
    val disclaimer: String,
)

data class EnrichedHolding(
    val raw: Holding,
    val entity: Entity,
    val pnl: Double,
    val pnlPct: Double,
)

data class Overview(
    val meta: Meta,
    val cash: CashPool,
    val totalMv: Double,
    val totalPnl: Double,
    val totalPnlPct: Double,
    val todayBuy: Double,
    val todaySell: Double,
    val todayNet: Double,
    val holdingCount: Int,
    val todayFlows: List<EnrichedHolding>,
    val indexBreakdown: List<IndexBucket>,
    val topHoldings: List<EnrichedHolding>,
    val holdings: List<EnrichedHolding> = emptyList(),
    val todayMetricLabel: String = "相对昨收市值波动",
)

data class IndexBucket(
    val index: String,
    val mv: Double,
    val today: Double,
    val weight: Double,
)

data class CompareBundle(
    val meta: Meta,
    val series: Map<String, List<SeriesPoint>>,
    val legend: List<LegendItem>,
)

data class LegendItem(
    val key: String,
    val name: String,
    val colorArgb: Long,
)
