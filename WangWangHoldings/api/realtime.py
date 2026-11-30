#!/usr/bin/env python3
"""实时拉取腾讯/新浪行情，按年报披露占比估算国家队宽基 ETF 持仓。"""

from __future__ import annotations

import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "holdings_config.json"
SNAP_PATH = Path(os.environ.get("WANGWANG_SNAP", "/tmp/wangwang_snapshot.json"))

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"


def _http(url: str, referer: str = "https://finance.sina.com.cn/", timeout: float = 20) -> bytes:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Referer": referer, "Accept": "*/*"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def load_config() -> dict[str, Any]:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def _decode_mixed(raw: bytes) -> str:
    for enc in ("utf-8", "gbk", "gb18030"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "ignore")


def fetch_tencent(symbols: list[str]) -> dict[str, dict[str, Any]]:
    """symbols like sh510300 / sz159915 / sh000300 / sz399006"""
    q = ",".join(symbols)
    text = _decode_mixed(_http(f"https://qt.gtimg.cn/q={q}", "https://gu.qq.com/"))
    out: dict[str, dict[str, Any]] = {}
    for line in text.strip().split(";"):
        line = line.strip()
        if not line or '="' not in line:
            continue
        # v_sh510300="..."
        left, right = line.split("=", 1)
        sym = left.replace("v_", "").strip()
        payload = right.strip().strip(";").strip('"')
        p = payload.split("~")
        if len(p) < 50:
            continue
        try:
            price = float(p[3] or 0)
            prev = float(p[4] or 0)
            open_ = float(p[5] or 0)
            # 总市值（元）常见位于 72；若缺失则用成交额等兜底
            mv = 0.0
            for idx in (72, 73, 76):
                if idx < len(p) and p[idx]:
                    try:
                        mv = float(p[idx])
                        if mv > 1e8:
                            break
                    except ValueError:
                        pass
            chg_pct = float(p[32] or 0) if len(p) > 32 and p[32] else (
                ((price - prev) / prev * 100) if prev else 0.0
            )
            amount = 0.0
            if len(p) > 37 and p[37]:
                # 腾讯成交额字段单位常为万元
                try:
                    amount = float(p[37]) * 10000.0
                except ValueError:
                    amount = 0.0
            out[sym] = {
                "symbol": sym,
                "name": p[1],
                "code": p[2],
                "price": price,
                "prevClose": prev,
                "open": open_,
                "changePct": chg_pct,
                "marketValue": mv,  # 元
                "amount": amount,
                "time": p[30] if len(p) > 30 else "",
            }
        except (ValueError, IndexError):
            continue
    return out


def fetch_kline(symbol: str, n: int = 80) -> list[dict[str, Any]]:
    url = (
        "https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/"
        f"CN_MarketData.getKLineData?symbol={symbol}&scale=240&ma=no&datalen={n}"
    )
    text = _decode_mixed(_http(url))
    rows = json.loads(text)
    return [
        {
            "date": r["day"][5:].lstrip("0").replace("-0", "/") if False else f"{int(r['day'][5:7])}/{int(r['day'][8:10])}",
            "fullDate": r["day"],
            "close": float(r["close"]),
        }
        for r in rows
    ]


def _load_snap() -> dict[str, Any]:
    if SNAP_PATH.exists():
        try:
            return json.loads(SNAP_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def _save_snap(data: dict[str, Any]) -> None:
    SNAP_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def build_overview() -> dict[str, Any]:
    cfg = load_config()
    holdings_cfg = cfg["holdings"]
    entities = cfg["entities"]

    symbols = [f"{h['market']}{h['code']}" for h in holdings_cfg]
    index_syms = ["sh000300", "sz399006"]
    quotes = fetch_tencent(symbols + index_syms)

    snap = _load_snap()
    prev_shares = (snap.get("fundShares") or {})  # code -> 亿份

    enriched = []
    today_buy = 0.0
    today_sell = 0.0
    total_mv = 0.0
    total_cost = 0.0
    fund_shares_now: dict[str, float] = {}

    for h in holdings_cfg:
        sym = f"{h['market']}{h['code']}"
        q = quotes.get(sym)
        if not q or q["price"] <= 0 or q["marketValue"] <= 0:
            continue
        fund_mv_yi = q["marketValue"] / 1e8
        fund_shares = fund_mv_yi / q["price"]  # 亿份
        fund_shares_now[h["code"]] = fund_shares
        pct = float(h["pctOfFund"]) / 100.0
        hold_shares = fund_shares * pct
        hold_mv = fund_mv_yi * pct
        cost = hold_shares * float(h["costPerShare"])
        pnl = hold_mv - cost
        pnl_pct = (pnl / cost * 100.0) if cost else 0.0

        # 份额变动（亿份）：相对缓存昨值；无缓存则用 0
        prev = prev_shares.get(h["code"])
        share_delta_fund = (fund_shares - prev) if prev is not None else 0.0
        share_delta = share_delta_fund * pct
        value_delta = share_delta * q["price"]

        # 若无份额缓存，用价格波动展示市值变动（单独字段）
        price_mv_delta = hold_shares * (q["price"] - q["prevClose"])

        ent = entities[h["entity"]]
        enriched.append(
            {
                "code": h["code"],
                "name": h["name"],
                "index": h["index"],
                "entity": h["entity"],
                "entityName": ent["name"],
                "entityShort": ent["short"],
                "entityColor": ent["color"],
                "price": round(q["price"], 4),
                "prevClose": round(q["prevClose"], 4),
                "changePct": round(q["changePct"], 2),
                "pctOfFund": h["pctOfFund"],
                "fundMarketValue": round(fund_mv_yi, 2),
                "fundShares": round(fund_shares, 2),
                "shares": round(hold_shares, 2),
                "marketValue": round(hold_mv, 2),
                "costBasis": round(cost, 2),
                "pnl": round(pnl, 2),
                "pnlPct": round(pnl_pct, 2),
                "todayChangeShares": round(share_delta, 4),
                "todayChangeValue": round(value_delta, 2),
                "todayPriceMvDelta": round(price_mv_delta, 2),
                "quoteTime": q.get("time") or "",
            }
        )
        total_mv += hold_mv
        total_cost += cost

    share_delta_available = bool(prev_shares)
    # 今日主指标：相对昨收的持仓市值波动（行情实时可得）
    # 份额增减另存 shareCreation* 字段（需跨日快照）
    for e in enriched:
        e["shareCreationShares"] = e["todayChangeShares"]
        e["shareCreationValue"] = e["todayChangeValue"]
        delta = e["todayPriceMvDelta"]
        e["todayChangeValue"] = delta
        if e["price"]:
            e["todayChangeShares"] = round(delta / e["price"], 4)
        if delta > 0:
            today_buy += delta
        elif delta < 0:
            today_sell += delta

    # 更新快照（按交易日覆盖）
    trade_date = time.strftime("%Y-%m-%d")
    _save_snap(
        {
            "date": trade_date,
            "updatedAt": int(time.time()),
            "fundShares": fund_shares_now,
        }
    )

    total_pnl = total_mv - total_cost
    total_pnl_pct = (total_pnl / total_cost * 100.0) if total_cost else 0.0
    today_net = today_buy + today_sell

    flows = sorted(
        [e for e in enriched if abs(e["todayChangeValue"]) > 1e-6],
        key=lambda x: abs(x["todayChangeValue"]),
        reverse=True,
    )

    by_index: dict[str, dict[str, float]] = {}
    for e in enriched:
        b = by_index.setdefault(e["index"], {"mv": 0.0, "today": 0.0})
        b["mv"] += e["marketValue"]
        b["today"] += e["todayChangeValue"]
    index_breakdown = [
        {
            "index": k,
            "mv": round(v["mv"], 2),
            "today": round(v["today"], 2),
            "weight": round(v["mv"] / total_mv * 100, 1) if total_mv else 0,
        }
        for k, v in sorted(by_index.items(), key=lambda kv: kv[1]["mv"], reverse=True)
    ]

    hs = quotes.get("sh000300") or {}
    cyb = quotes.get("sz399006") or {}

    return {
        "live": True,
        "fetchedAt": int(time.time()),
        "fetchedAtText": time.strftime("%Y-%m-%d %H:%M:%S"),
        "meta": {
            "asOf": trade_date,
            "disclosureAsOf": cfg["disclosureAsOf"],
            "source": "腾讯财经实时行情 + 年报披露持仓占比",
            "disclaimer": cfg["disclosureNote"],
        },
        "cash": {
            "remaining": None,
            "remainingText": "未披露",
            "deployed": None,
            "totalBudget": None,
            "note": "国家队剩余现金筹码无公开实时披露",
            "usedPct": None,
        },
        "indices": {
            "hs300": {
                "name": "沪深300",
                "price": hs.get("price"),
                "changePct": hs.get("changePct"),
            },
            "cyb": {
                "name": "创业板指",
                "price": cyb.get("price"),
                "changePct": cyb.get("changePct"),
            },
        },
        "summary": {
            "totalMV": round(total_mv, 2),
            "totalPnl": round(total_pnl, 2),
            "totalPnlPct": round(total_pnl_pct, 2),
            "todayBuy": round(today_buy, 2),
            "todaySell": round(today_sell, 2),
            "todayNet": round(today_net, 2),
            "holdingCount": len(enriched),
            "shareDeltaAvailable": share_delta_available,
            "todayMetric": "price_mv",
            "todayMetricLabel": "相对昨收市值波动",
        },
        "todayFlows": flows,
        "indexBreakdown": index_breakdown,
        "holdings": sorted(enriched, key=lambda x: x["marketValue"], reverse=True),
        "topHoldings": sorted(enriched, key=lambda x: x["marketValue"], reverse=True)[:5],
    }


def build_compare(days: int = 80) -> dict[str, Any]:
    cfg = load_config()
    # 用持仓市值加权：对各 ETF 归一化收盘价按占比加权，近似「国家队份额市值」走势
    series_close: dict[str, list[float]] = {}
    dates: list[str] = []
    weights = []
    for h in cfg["holdings"]:
        sym = f"{h['market']}{h['code']}"
        try:
            kl = fetch_kline(sym, days)
        except Exception:
            continue
        if not kl:
            continue
        if not dates:
            dates = [x["date"] for x in kl]
        series_close[h["code"]] = [x["close"] for x in kl]
        weights.append((h["code"], float(h["pctOfFund"]) * 0.01))

    team = []
    if series_close and dates:
        # align by min length
        n = min(len(dates), *(len(v) for v in series_close.values()))
        dates = dates[-n:]
        base = None
        for i in range(n):
            s = 0.0
            wsum = 0.0
            for code, w in weights:
                arr = series_close.get(code)
                if not arr or len(arr) < n:
                    continue
                s += arr[-n + i] * w
                wsum += w
            val = s / wsum if wsum else 0.0
            if base is None:
                base = val or 1.0
            team.append({"date": dates[i], "value": round(val / base * 100, 2)})

    def norm_index(sym: str) -> list[dict[str, Any]]:
        kl = fetch_kline(sym, days)
        if not kl:
            return []
        b = kl[0]["close"] or 1.0
        return [{"date": x["date"], "value": round(x["close"] / b * 100, 2)} for x in kl]

    cyb = norm_index("sz399006")
    hs300 = norm_index("sh000300")
    # trim to common length
    n = min(len(team) or 10**9, len(cyb) or 10**9, len(hs300) or 10**9)
    if n < 10**9:
        team, cyb, hs300 = team[-n:], cyb[-n:], hs300[-n:]

    return {
        "live": True,
        "meta": {
            "asOf": time.strftime("%Y-%m-%d"),
            "source": "新浪财经日K + 年报占比加权",
            "disclaimer": cfg["disclosureNote"],
        },
        "legend": [
            {"key": "team", "name": "国家队(占比加权)", "color": "#3ECFBF"},
            {"key": "cyb", "name": "创业板指", "color": "#D4A84B"},
            {"key": "hs300", "name": "沪深300", "color": "#7B9ED9"},
        ],
        "series": {"team": team, "cyb": cyb, "hs300": hs300},
    }


if __name__ == "__main__":
    ov = build_overview()
    print(json.dumps({
        "live": ov["live"],
        "fetchedAtText": ov["fetchedAtText"],
        "totalMV": ov["summary"]["totalMV"],
        "totalPnl": ov["summary"]["totalPnl"],
        "todayNet": ov["summary"]["todayNet"],
        "count": ov["summary"]["holdingCount"],
        "hs300": ov["indices"]["hs300"],
        "cyb": ov["indices"]["cyb"],
        "top3": [(x["code"], x["marketValue"], x["price"], x["changePct"]) for x in ov["topHoldings"][:3]],
    }, ensure_ascii=False, indent=2))
