package com.gglee.wangwangholdings.data.remote

import android.content.Context
import com.gglee.wangwangholdings.data.CashPool
import com.gglee.wangwangholdings.data.CompareBundle
import com.gglee.wangwangholdings.data.EnrichedHolding
import com.gglee.wangwangholdings.data.Entity
import com.gglee.wangwangholdings.data.Holding
import com.gglee.wangwangholdings.data.IndexBucket
import com.gglee.wangwangholdings.data.LegendItem
import com.gglee.wangwangholdings.data.Meta
import com.gglee.wangwangholdings.data.Overview
import com.gglee.wangwangholdings.data.SeriesPoint
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.Charset
import java.time.LocalDate
import kotlin.math.abs

class LiveMarketRepository(private val context: Context) {
    data class LiveState(
        val overview: Overview,
        val compare: CompareBundle,
        val fetchedAtText: String,
        val live: Boolean = true,
    )

    private data class Quote(
        val symbol: String,
        val name: String,
        val code: String,
        val price: Double,
        val prevClose: Double,
        val changePct: Double,
        val marketValue: Double,
    )

    private data class CfgHolding(
        val code: String,
        val market: String,
        val name: String,
        val index: String,
        val entity: String,
        val pctOfFund: Double,
        val costPerShare: Double,
    )

    suspend fun load(): LiveState = withContext(Dispatchers.IO) {
        val root = JSONObject(context.assets.open("holdings_config.json").bufferedReader().readText())
        val disclosureAsOf = root.getString("disclosureAsOf")
        val disclosureNote = root.getString("disclosureNote")
        val entitiesJson = root.getJSONObject("entities")
        val entities = mutableMapOf<String, Entity>()
        entitiesJson.keys().forEach { id ->
            val e = entitiesJson.getJSONObject(id)
            val color = android.graphics.Color.parseColor(e.getString("color")).toLong() and 0xFFFFFFFFL
            entities[id] = Entity(id, e.getString("name"), e.getString("short"), 0xFF000000L or color)
        }
        // fix colors as ARGB long
        entitiesJson.keys().forEach { id ->
            val e = entitiesJson.getJSONObject(id)
            val c = e.getString("color").removePrefix("#")
            val argb = ("FF$c").toLong(16)
            entities[id] = Entity(id, e.getString("name"), e.getString("short"), argb)
        }

        val cfg = mutableListOf<CfgHolding>()
        val arr = root.getJSONArray("holdings")
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            cfg += CfgHolding(
                o.getString("code"),
                o.getString("market"),
                o.getString("name"),
                o.getString("index"),
                o.getString("entity"),
                o.getDouble("pctOfFund"),
                o.getDouble("costPerShare"),
            )
        }

        val symbols = cfg.map { "${it.market}${it.code}" } + listOf("sh000300", "sz399006")
        val quotes = fetchTencent(symbols)

        var todayBuy = 0.0
        var todaySell = 0.0
        var totalMv = 0.0
        var totalCost = 0.0
        val enriched = mutableListOf<EnrichedHolding>()
        val byIndex = linkedMapOf<String, IndexBucket>()

        cfg.forEach { h ->
            val q = quotes["${h.market}${h.code}"] ?: return@forEach
            if (q.price <= 0 || q.marketValue <= 0) return@forEach
            val fundMvYi = q.marketValue / 1e8
            val fundShares = fundMvYi / q.price
            val pct = h.pctOfFund / 100.0
            val holdShares = fundShares * pct
            val holdMv = fundMvYi * pct
            val cost = holdShares * h.costPerShare
            val pnl = holdMv - cost
            val pnlPct = if (cost == 0.0) 0.0 else pnl / cost * 100.0
            val priceMvDelta = holdShares * (q.price - q.prevClose)
            if (priceMvDelta > 0) todayBuy += priceMvDelta else todaySell += priceMvDelta

            val entity = entities[h.entity] ?: Entity(h.entity, h.entity, h.entity, 0xFF888888)
            val raw = Holding(
                code = h.code,
                name = h.name,
                index = h.index,
                shares = holdShares,
                marketValue = holdMv,
                costBasis = cost,
                pctOfFund = h.pctOfFund,
                entityId = h.entity,
                todayChangeShares = if (q.price == 0.0) 0.0 else priceMvDelta / q.price,
                todayChangeValue = priceMvDelta,
            )
            enriched += EnrichedHolding(raw, entity, pnl, pnlPct)
            totalMv += holdMv
            totalCost += cost
            val cur = byIndex[h.index]
            if (cur == null) byIndex[h.index] = IndexBucket(h.index, holdMv, priceMvDelta, 0.0)
            else byIndex[h.index] = cur.copy(mv = cur.mv + holdMv, today = cur.today + priceMvDelta)
        }

        val totalPnl = totalMv - totalCost
        val overview = Overview(
            meta = Meta(
                asOf = LocalDate.now().toString(),
                source = "腾讯财经实时行情 + 年报披露持仓占比",
                disclaimer = disclosureNote,
            ),
            cash = CashPool(
                totalBudget = 0.0,
                deployed = 0.0,
                remaining = Double.NaN,
                note = "国家队剩余现金筹码无公开实时披露",
            ),
            totalMv = totalMv,
            totalPnl = totalPnl,
            totalPnlPct = if (totalCost == 0.0) 0.0 else totalPnl / totalCost * 100.0,
            todayBuy = todayBuy,
            todaySell = todaySell,
            todayNet = todayBuy + todaySell,
            holdingCount = enriched.size,
            todayFlows = enriched.filter { abs(it.raw.todayChangeValue) > 1e-6 }
                .sortedByDescending { abs(it.raw.todayChangeValue) },
            indexBreakdown = byIndex.values
                .sortedByDescending { it.mv }
                .map { it.copy(weight = if (totalMv == 0.0) 0.0 else it.mv / totalMv * 100.0) },
            topHoldings = enriched.sortedByDescending { it.raw.marketValue }.take(5),
            holdings = enriched.sortedByDescending { it.raw.marketValue },
            todayMetricLabel = "相对昨收市值波动",
        )

        val compare = buildCompare(cfg)
        val fetchedAt = java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.CHINA)
            .format(java.util.Date())
        // stash disclosure date into meta via source field already; UI can show fetchedAt separately
        LiveState(overview.copy(meta = overview.meta.copy(asOf = "$fetchedAt · 占比披露 ${disclosureAsOf}")), compare, fetchedAt)
    }

    private fun buildCompare(cfg: List<CfgHolding>): CompareBundle {
        val weightPairs = mutableListOf<Pair<String, Double>>()
        val closes = mutableMapOf<String, List<Double>>()
        var dates = listOf<String>()
        cfg.forEach { h ->
            val sym = "${h.market}${h.code}"
            val kl = fetchKline(sym, 80)
            if (kl.isEmpty()) return@forEach
            if (dates.isEmpty()) dates = kl.map { it.first }
            closes[h.code] = kl.map { it.second }
            weightPairs += h.code to h.pctOfFund / 100.0
        }
        val team = mutableListOf<SeriesPoint>()
        if (closes.isNotEmpty() && dates.isNotEmpty()) {
            val n = minOf(dates.size, closes.values.minOf { it.size })
            val d = dates.takeLast(n)
            var base = 0.0
            for (i in 0 until n) {
                var s = 0.0
                var wsum = 0.0
                weightPairs.forEach { (code, w) ->
                    val arr = closes[code] ?: return@forEach
                    if (arr.size < n) return@forEach
                    s += arr[arr.size - n + i] * w
                    wsum += w
                }
                val v = if (wsum == 0.0) 0.0 else s / wsum
                if (i == 0) base = if (v == 0.0) 1.0 else v
                team += SeriesPoint(d[i], v / base * 100.0)
            }
        }
        fun norm(sym: String): List<SeriesPoint> {
            val kl = fetchKline(sym, 80)
            if (kl.isEmpty()) return emptyList()
            val b = kl.first().second.let { if (it == 0.0) 1.0 else it }
            return kl.map { SeriesPoint(it.first, it.second / b * 100.0) }
        }
        var cyb = norm("sz399006")
        var hs = norm("sh000300")
        val n = listOf(team.size, cyb.size, hs.size).filter { it > 0 }.minOrNull() ?: 0
        val t = if (n > 0) team.takeLast(n) else team
        cyb = if (n > 0) cyb.takeLast(n) else cyb
        hs = if (n > 0) hs.takeLast(n) else hs
        return CompareBundle(
            meta = Meta(LocalDate.now().toString(), "新浪财经日K + 年报占比加权", "真实行情对比"),
            series = mapOf("team" to t, "cyb" to cyb, "hs300" to hs),
            legend = listOf(
                LegendItem("team", "国家队(占比加权)", 0xFF3ECFBF),
                LegendItem("cyb", "创业板指", 0xFFD4A84B),
                LegendItem("hs300", "沪深300", 0xFF7B9ED9),
            ),
        )
    }

    private fun fetchTencent(symbols: List<String>): Map<String, Quote> {
        val url = URL("https://qt.gtimg.cn/q=${symbols.joinToString(",")}")
        val conn = (url.openConnection() as HttpURLConnection).apply {
            connectTimeout = 15000
            readTimeout = 20000
            setRequestProperty("User-Agent", "Mozilla/5.0")
            setRequestProperty("Referer", "https://gu.qq.com/")
        }
        val bytes = conn.inputStream.readBytes()
        val text = decodeMixed(bytes)
        val out = mutableMapOf<String, Quote>()
        text.split(";").forEach { line ->
            val l = line.trim()
            if (!l.contains("=\"")) return@forEach
            val left = l.substringBefore("=").replace("v_", "").trim()
            val payload = l.substringAfter("=\"").trim().trimEnd('"')
            val p = payload.split("~")
            if (p.size < 50) return@forEach
            val price = p[3].toDoubleOrNull() ?: return@forEach
            val prev = p[4].toDoubleOrNull() ?: 0.0
            var mv = 0.0
            listOf(72, 73, 76).forEach { idx ->
                if (idx < p.size) {
                    val v = p[idx].toDoubleOrNull()
                    if (v != null && v > 1e8) mv = v
                }
            }
            val chg = p.getOrNull(32)?.toDoubleOrNull()
                ?: if (prev == 0.0) 0.0 else (price - prev) / prev * 100.0
            out[left] = Quote(left, p[1], p[2], price, prev, chg, mv)
        }
        return out
    }

    private fun fetchKline(symbol: String, n: Int): List<Pair<String, Double>> {
        val url = URL(
            "https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/" +
                "CN_MarketData.getKLineData?symbol=$symbol&scale=240&ma=no&datalen=$n",
        )
        val conn = (url.openConnection() as HttpURLConnection).apply {
            connectTimeout = 15000
            readTimeout = 20000
            setRequestProperty("User-Agent", "Mozilla/5.0")
            setRequestProperty("Referer", "https://finance.sina.com.cn/")
        }
        val text = decodeMixed(conn.inputStream.readBytes())
        val arr = org.json.JSONArray(text)
        val out = mutableListOf<Pair<String, Double>>()
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            val day = o.getString("day") // yyyy-MM-dd
            val label = "${day.substring(5, 7).toInt()}/${day.substring(8, 10).toInt()}"
            out += label to o.getString("close").toDouble()
        }
        return out
    }

    private fun decodeMixed(bytes: ByteArray): String {
        listOf("UTF-8", "GBK", "GB18030").forEach { enc ->
            try {
                return String(bytes, Charset.forName(enc))
            } catch (_: Exception) {
            }
        }
        return bytes.toString(Charsets.UTF_8)
    }
}
