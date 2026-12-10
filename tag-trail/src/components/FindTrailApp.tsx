"use client";

import { FormEvent, useEffect, useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { formatDistance, parseCoordinates, pathLengthMeters } from "../lib/geo";
import type { Device, Point } from "../lib/types";

const TrailMap = dynamic(() => import("./TrailMap"), {
  ssr: false,
  loading: () => <div className="trail-map trail-map--loading">地图加载中…</div>,
});

type Me = {
  verified: boolean;
  name?: string;
  simulated?: boolean;
};

type TokenInfo = {
  id: string;
  label: string;
  token_prefix: string;
  created_at: string | null;
  last_used_at: string | null;
  revoked: boolean;
};

const COLORS = ["#1f6f8b", "#c45c26", "#2a9d8f", "#6b4f3a", "#3d5a80"];

function formatWhen(iso: string | null): string {
  if (!iso) return "尚无位置";
  return new Date(iso).toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FindTrailApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [activePointId, setActivePointId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [coords, setCoords] = useState("");
  const [pointNote, setPointNote] = useState("");
  const [recordedAt, setRecordedAt] = useState("");
  const [clickArmed, setClickArmed] = useState(true);
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [showAuto, setShowAuto] = useState(false);

  const selected = devices.find((d) => d.id === selectedId) ?? null;

  const distance = useMemo(() => pathLengthMeters(points), [points]);

  async function refreshDevices(preferId?: string | null) {
    const res = await fetch("/api/devices", { cache: "no-store" });
    if (!res.ok) throw new Error("无法读取设备列表");
    const data = (await res.json()) as { devices: Device[] };
    setDevices(data.devices);
    const nextId =
      preferId && data.devices.some((d) => d.id === preferId)
        ? preferId
        : data.devices[0]?.id ?? null;
    setSelectedId(nextId);
    return nextId;
  }

  async function loadDevice(id: string | null) {
    if (!id) {
      setPoints([]);
      return;
    }
    const res = await fetch(`/api/devices/${id}`, { cache: "no-store" });
    if (!res.ok) throw new Error("无法读取轨迹");
    const data = (await res.json()) as { device: Device & { points: Point[] } };
    setPoints(data.device.points);
    setActivePointId(data.device.points.at(-1)?.id ?? null);
  }

  async function refreshTokens() {
    const res = await fetch("/api/tokens", { cache: "no-store" });
    if (!res.ok) throw new Error("无法读取自动上报令牌");
    const data = (await res.json()) as { tokens: TokenInfo[] };
    setTokens(data.tokens.filter((t) => !t.revoked));
  }

  useEffect(() => {
    startTransition(async () => {
      try {
        const meRes = await fetch("/api/me", { cache: "no-store" });
        if (meRes.ok) setMe(await meRes.json());
        else setMe({ verified: false });

        const id = await refreshDevices();
        await loadDevice(id);
        await refreshTokens();
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    startTransition(async () => {
      try {
        await loadDevice(selectedId);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      }
    });
  }, [selectedId]);

  async function createDevice(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = await fetch("/api/devices", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, note, color: COLORS[devices.length % COLORS.length] }),
    });
    if (!res.ok) {
      setError("添加设备失败");
      return;
    }
    const data = (await res.json()) as { id: string };
    setName("");
    setNote("");
    setShowAdd(false);
    await refreshDevices(data.id);
  }

  async function seedSample() {
    setError(null);
    const res = await fetch("/api/devices", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ seedSample: true }),
    });
    if (!res.ok) {
      setError("加载示例失败");
      return;
    }
    const data = (await res.json()) as { id: string };
    await refreshDevices(data.id);
  }

  async function addPoint(input: {
    lat: number;
    lng: number;
    source: string;
    note?: string;
  }) {
    if (!selectedId) return;
    setError(null);
    const body = {
      lat: input.lat,
      lng: input.lng,
      source: input.source,
      note: input.note ?? pointNote,
      recorded_at: recordedAt ? new Date(recordedAt).toISOString() : undefined,
    };
    const res = await fetch(`/api/devices/${selectedId}/points`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setError("记录位置失败");
      return;
    }
    setCoords("");
    setPointNote("");
    await refreshDevices(selectedId);
    await loadDevice(selectedId);
  }

  async function submitCoords(event: FormEvent) {
    event.preventDefault();
    const parsed = parseCoordinates(coords);
    if (!parsed) {
      setError("坐标格式不对，试试 31.23, 121.47");
      return;
    }
    await addPoint({ ...parsed, source: "paste" });
  }

  async function deleteDevice() {
    if (!selectedId || !selected) return;
    if (!window.confirm(`删除「${selected.name}」及其全部轨迹？`)) return;
    const res = await fetch(`/api/devices/${selectedId}`, { method: "DELETE" });
    if (!res.ok) {
      setError("删除失败");
      return;
    }
    const next = await refreshDevices(null);
    await loadDevice(next);
  }

  async function deletePoint(pointId: string) {
    if (!selectedId) return;
    const res = await fetch(`/api/devices/${selectedId}/points?pointId=${pointId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("删除位置点失败");
      return;
    }
    await refreshDevices(selectedId);
    await loadDevice(selectedId);
  }

  async function createToken() {
    setError(null);
    setFreshToken(null);
    const res = await fetch("/api/tokens", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ label: "自动上报" }),
    });
    if (!res.ok) {
      setError(res.status === 400 ? "令牌数量已达上限，先吊销旧的" : "生成令牌失败");
      return;
    }
    const data = (await res.json()) as { token: string };
    setFreshToken(data.token);
    await refreshTokens();
  }

  async function revokeToken(id: string) {
    const res = await fetch(`/api/tokens/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("吊销失败");
      return;
    }
    if (freshToken) setFreshToken(null);
    await refreshTokens();
  }

  return (
    <div className="app-shell">
      <div className="map-plane" aria-hidden={false}>
        <TrailMap
          points={points}
          color={selected?.color ?? "#1f6f8b"}
          activePointId={activePointId}
          onMapClick={
            clickArmed && selectedId
              ? (lat, lng) => {
                  void addPoint({ lat, lng, source: "map" });
                }
              : undefined
          }
        />
      </div>

      <header className="hero-brand">
        <p className="brand">寻迹</p>
        <h1>把「查找」里看到的位置留下来</h1>
        <p className="lede">
          Apple「查找」只显示当下位置。在这里记下别人分享的 iPhone
          坐标，拼成一段可回看的轨迹。
        </p>
        {me?.simulated ? (
          <p className="hint">本地预览使用模拟登录身份，发布后会按你的 Cursor 账号隔离数据。</p>
        ) : null}
      </header>

      <aside className="panel">
        <div className="panel-top">
          <div className="device-tabs" role="tablist" aria-label="设备">
            {devices.map((device) => (
              <button
                key={device.id}
                type="button"
                role="tab"
                aria-selected={device.id === selectedId}
                className={device.id === selectedId ? "device-tab is-active" : "device-tab"}
                style={{ ["--device-color" as string]: device.color }}
                onClick={() => setSelectedId(device.id)}
              >
                <span className="device-dot" />
                <span className="device-label">
                  <strong>{device.name}</strong>
                  <small>{formatWhen(device.last_seen_at)}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="panel-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
              添加设备
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowAuto((v) => !v)}
            >
              {showAuto ? "收起自动记录" : "自动记录"}
            </button>
            {devices.length === 0 ? (
              <button type="button" className="btn btn-ghost" onClick={() => void seedSample()}>
                加载示例轨迹
              </button>
            ) : null}
          </div>
        </div>

        {showAuto ? (
          <section className="auto-block">
            <div className="section-head">
              <h2>自动记录</h2>
            </div>
            <p className="help">
              网页无法直接读取 Apple「查找」。做法是：在你的 Mac
              上跑定时脚本，把读到的位置推送到这里。应用侧已支持自动接收、去重与限流。
            </p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => void createToken()}>
                生成上报令牌
              </button>
            </div>
            {freshToken ? (
              <div className="token-box">
                <p>令牌只显示一次，请立刻复制：</p>
                <code>{freshToken}</code>
              </div>
            ) : null}
            {tokens.length > 0 ? (
              <ul className="token-list">
                {tokens.map((token) => (
                  <li key={token.id}>
                    <span>
                      <strong>{token.label}</strong>
                      <small>
                        {token.token_prefix}… · 最近使用 {formatWhen(token.last_used_at)}
                      </small>
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      onClick={() => void revokeToken(token.id)}
                    >
                      吊销
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">还没有令牌。</p>
            )}
            <pre className="code-sample">{`FIND_TRAIL_URL=https://你的应用地址 \\
FIND_TRAIL_TOKEN=ft_你的令牌 \\
DEVICE_NAME='${selected?.name || "爸爸的 iPhone"}' \\
node helpers/auto-report.mjs --watch ./location.json --every 120`}</pre>
            <p className="help">
              把「查找」导出的最新坐标写进 location.json，脚本会定时上报。仓库里有
              helpers/auto-report.mjs。
            </p>
          </section>
        ) : null}

        {showAdd ? (
          <form className="form-block" onSubmit={(e) => void createDevice(e)}>
            <label>
              对方怎么称呼
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：爸爸的 iPhone"
                required
                maxLength={80}
              />
            </label>
            <label>
              备注（可选）
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="家庭共享 / 查找里看到的名字"
                maxLength={200}
              />
            </label>
            <div className="row">
              <button type="submit" className="btn btn-primary">
                保存
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>
                取消
              </button>
            </div>
          </form>
        ) : null}

        {selected ? (
          <>
            <section className="stats">
              <div>
                <span>位置点</span>
                <strong>{points.length}</strong>
              </div>
              <div>
                <span>轨迹路程</span>
                <strong>{points.length > 1 ? formatDistance(distance) : "—"}</strong>
              </div>
              <div>
                <span>最近出现</span>
                <strong>{formatWhen(selected.last_seen_at)}</strong>
              </div>
            </section>

            <section className="log-block">
              <div className="section-head">
                <h2>记下这次在「查找」看到的位置</h2>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={clickArmed}
                    onChange={(e) => setClickArmed(e.target.checked)}
                  />
                  点击地图打点
                </label>
              </div>
              <p className="help">
                打开 iPhone「查找」→ 点开对方 → 对照地图点一下，或粘贴坐标（纬度, 经度）。
              </p>
              <form className="form-block" onSubmit={(e) => void submitCoords(e)}>
                <label>
                  坐标
                  <input
                    value={coords}
                    onChange={(e) => setCoords(e.target.value)}
                    placeholder="31.2392, 121.4997"
                  />
                </label>
                <div className="row-2">
                  <label>
                    看到的时间
                    <input
                      type="datetime-local"
                      value={recordedAt}
                      onChange={(e) => setRecordedAt(e.target.value)}
                    />
                  </label>
                  <label>
                    地点备注
                    <input
                      value={pointNote}
                      onChange={(e) => setPointNote(e.target.value)}
                      placeholder="外滩 / 公司附近"
                      maxLength={200}
                    />
                  </label>
                </div>
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  记录这个位置
                </button>
              </form>
            </section>

            <section className="timeline">
              <div className="section-head">
                <h2>轨迹时间线</h2>
                <button type="button" className="btn btn-danger-ghost" onClick={() => void deleteDevice()}>
                  删除设备
                </button>
              </div>
              {points.length === 0 ? (
                <p className="empty">还没有点。打开「查找」对照地图点一下即可。</p>
              ) : (
                <ol>
                  {points
                    .slice()
                    .reverse()
                    .map((point, reverseIndex) => {
                      const index = points.length - reverseIndex;
                      return (
                        <li
                          key={point.id}
                          className={point.id === activePointId ? "is-active" : undefined}
                        >
                          <button
                            type="button"
                            className="timeline-main"
                            onClick={() => setActivePointId(point.id)}
                          >
                            <span className="idx">{index}</span>
                            <span>
                              <strong>
                                {new Date(point.recorded_at).toLocaleString("zh-CN", {
                                  timeZone: "Asia/Shanghai",
                                })}
                              </strong>
                              <small>
                                {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
                                {point.note ? ` · ${point.note}` : ""}
                                {point.source === "sample"
                                  ? " · 示例"
                                  : point.source === "auto"
                                    ? " · 自动"
                                    : ""}
                              </small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            aria-label="删除该点"
                            onClick={() => void deletePoint(point.id)}
                          >
                            ×
                          </button>
                        </li>
                      );
                    })}
                </ol>
              )}
            </section>
          </>
        ) : (
          <p className="empty grow">
            先添加一个在「查找」里能看到的 iPhone，例如家人或朋友分享位置的设备。
          </p>
        )}

        {error ? <p className="error">{error}</p> : null}
      </aside>
    </div>
  );
}
