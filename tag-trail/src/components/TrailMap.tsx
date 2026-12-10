"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import type { Point } from "../lib/types";

type Props = {
  points: Point[];
  color: string;
  onMapClick?: (lat: number, lng: number) => void;
  activePointId?: string | null;
  className?: string;
};

export default function TrailMap({
  points,
  color,
  onMapClick,
  activePointId,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const overlayRef = useRef<LayerGroup | null>(null);
  const clickHandlerRef = useRef(onMapClick);
  const [mapReady, setMapReady] = useState(false);
  clickHandlerRef.current = onMapClick;

  useEffect(() => {
    let cancelled = false;

    async function setup() {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");

      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        zoomControl: false,
        attributionControl: true,
      }).setView([31.2304, 121.4737], 12);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const overlay = L.layerGroup().addTo(map);
      overlayRef.current = overlay;

      map.on("click", (event) => {
        clickHandlerRef.current?.(event.latlng.lat, event.latlng.lng);
      });

      mapRef.current = map;
      setMapReady(true);
      setTimeout(() => map.invalidateSize(), 40);
    }

    void setup();

    return () => {
      cancelled = true;
      setMapReady(false);
      mapRef.current?.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function redraw() {
      if (!mapReady || !mapRef.current || !overlayRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !mapRef.current || !overlayRef.current) return;

      const map = mapRef.current;
      const overlay = overlayRef.current;
      overlay.clearLayers();

      if (points.length === 0) return;

      const latlngs = points.map((p) => [p.lat, p.lng] as [number, number]);
      L.polyline(latlngs, {
        color,
        weight: 4,
        opacity: 0.88,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(overlay);

      points.forEach((point, index) => {
        const isActive = point.id === activePointId;
        const isLast = index === points.length - 1;
        L.circleMarker([point.lat, point.lng], {
          radius: isActive ? 9 : isLast ? 7 : 5,
          color: "#16324f",
          weight: isActive ? 3 : 1.5,
          fillColor: isActive ? "#f4a261" : color,
          fillOpacity: 0.95,
        })
          .bindTooltip(
            `${index + 1}. ${new Date(point.recorded_at).toLocaleString("zh-CN", {
              timeZone: "Asia/Shanghai",
              month: "numeric",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}${point.note ? ` · ${point.note}` : ""}`,
            { direction: "top", opacity: 0.95 },
          )
          .addTo(overlay);
      });

      map.fitBounds(L.latLngBounds(latlngs), { padding: [48, 48], maxZoom: 15 });
      setTimeout(() => map.invalidateSize(), 40);
    }

    void redraw();
    return () => {
      cancelled = true;
    };
  }, [points, color, activePointId, mapReady]);

  return <div ref={containerRef} className={className ?? "trail-map"} />;
}
