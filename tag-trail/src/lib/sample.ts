/** Shanghai-area demo trail for first-run preview (labeled as sample in UI). */
export const SAMPLE_DEVICE = {
  name: "示例：小明的 iPhone",
  note: "演示数据：模拟「查找」里看到的共享位置",
  color: "#c45c26",
};

export const SAMPLE_POINTS: Array<{
  lat: number;
  lng: number;
  recorded_at: string;
  note: string;
}> = [
  {
    lat: 31.2304,
    lng: 121.4737,
    recorded_at: "2026-03-08T01:10:00.000Z",
    note: "人民广场附近",
  },
  {
    lat: 31.2335,
    lng: 121.4802,
    recorded_at: "2026-03-08T02:40:00.000Z",
    note: "南京东路",
  },
  {
    lat: 31.2392,
    lng: 121.4997,
    recorded_at: "2026-03-08T04:05:00.000Z",
    note: "外滩",
  },
  {
    lat: 31.2451,
    lng: 121.5061,
    recorded_at: "2026-03-08T05:20:00.000Z",
    note: "陆家嘴方向",
  },
  {
    lat: 31.2358,
    lng: 121.5054,
    recorded_at: "2026-03-08T07:00:00.000Z",
    note: "世纪大道一带",
  },
];
