export type Device = {
  id: string;
  name: string;
  note: string;
  color: string;
  created_at: string;
  point_count: number;
  last_seen_at: string | null;
  last_lat: number | null;
  last_lng: number | null;
};

export type Point = {
  id: string;
  device_id: string;
  lat: number;
  lng: number;
  recorded_at: string;
  note: string;
  source: string;
};

export type DeviceDetail = Device & {
  points: Point[];
};
