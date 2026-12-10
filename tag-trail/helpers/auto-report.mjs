#!/usr/bin/env node
/**
 * 寻迹自动上报脚本（在你自己的 Mac / 电脑上跑）
 *
 * Apple 不允许网页直接读取「查找」。可行做法：
 * 1) 本机用任意方式拿到对方位置（查找缓存导出、第三方 Find My 工具、手动 JSON）
 * 2) 用这个脚本定时 POST 到寻迹的 /api/ingest
 *
 * 环境变量：
 *   FIND_TRAIL_URL    应用根地址，例如 https://find-trail-xxxx.example
 *   FIND_TRAIL_TOKEN  在网页「自动记录」里生成的令牌
 *   DEVICE_NAME       设备显示名，需与「查找」里看到的名字一致，例如 爸爸的 iPhone
 *
 * 用法：
 *   # 单次上报
 *   FIND_TRAIL_URL=... FIND_TRAIL_TOKEN=... DEVICE_NAME='爸爸的 iPhone' \
 *     node helpers/auto-report.mjs --lat 31.23 --lng 121.47 --note '自动'
 *
 *   # 从 JSON 文件读位置（适合接你自己的查找导出）
 *   node helpers/auto-report.mjs --file ./location.json
 *
 *   # 轮询 JSON 文件（文件更新就上报）
 *   node helpers/auto-report.mjs --watch ./location.json --every 60
 *
 * location.json 示例：
 *   { "lat": 31.23, "lng": 121.47, "recorded_at": "2026-03-08T08:00:00+08:00", "note": "公司" }
 */

import { readFile, stat, watch as fsWatch } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

function env(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`缺少环境变量 ${name}`);
  return value;
}

function arg(flag) {
  const i = process.argv.indexOf(flag);
  if (i === -1) return undefined;
  return process.argv[i + 1];
}

function has(flag) {
  return process.argv.includes(flag);
}

async function postPoint(point) {
  const base = env("FIND_TRAIL_URL").replace(/\/$/, "");
  const token = env("FIND_TRAIL_TOKEN");
  const deviceName = process.env.DEVICE_NAME?.trim() || point.device_name;
  if (!deviceName) throw new Error("需要 DEVICE_NAME 或 JSON 里的 device_name");

  const body = {
    device_name: deviceName,
    lat: point.lat,
    lng: point.lng,
    recorded_at: point.recorded_at,
    note: point.note ?? "自动上报",
  };

  const res = await fetch(`${base}/api/ingest`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`上报失败 ${res.status}: ${JSON.stringify(json)}`);
  }
  console.log(new Date().toISOString(), "ok", json);
  return json;
}

async function readLocationFile(path) {
  const raw = JSON.parse(await readFile(path, "utf8"));
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error("JSON 需要数字字段 lat / lng");
  }
  return {
    lat,
    lng,
    recorded_at: raw.recorded_at,
    note: raw.note,
    device_name: raw.device_name,
  };
}

async function main() {
  if (has("--help") || has("-h")) {
    console.log(`见文件头注释。常用：
  node helpers/auto-report.mjs --lat 31.23 --lng 121.47
  node helpers/auto-report.mjs --file ./location.json
  node helpers/auto-report.mjs --watch ./location.json --every 120`);
    return;
  }

  const file = arg("--file") || arg("--watch");
  const watchMode = has("--watch");
  const every = Number(arg("--every") ?? "120");

  if (file) {
    let lastFingerprint = "";
    const tick = async () => {
      const point = await readLocationFile(file);
      const fingerprint = `${point.lat},${point.lng},${point.recorded_at ?? ""}`;
      if (fingerprint === lastFingerprint) {
        console.log(new Date().toISOString(), "位置未变，跳过");
        return;
      }
      await postPoint(point);
      lastFingerprint = fingerprint;
    };

    await tick();
    if (!watchMode) return;

    console.log(`监视 ${file}，每 ${every}s 检查一次`);
    while (true) {
      await sleep(Math.max(15, every) * 1000);
      try {
        await tick();
      } catch (error) {
        console.error(error instanceof Error ? error.message : error);
      }
    }
  }

  const lat = Number(arg("--lat"));
  const lng = Number(arg("--lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error("请提供 --lat/--lng，或 --file/--watch");
  }
  await postPoint({
    lat,
    lng,
    recorded_at: arg("--at") || undefined,
    note: arg("--note") || "自动上报",
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
