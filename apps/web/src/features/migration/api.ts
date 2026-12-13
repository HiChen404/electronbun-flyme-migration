import { env } from "@flyme-archive/env/web";

declare global {
  interface Window {
    __API_BASE_URL__?: string;
    __FLYME_KEY__?: string;
  }
}

export interface Album {
  bytes: number;
  count: number;
  id: number;
  name: string;
  videos: number;
}

export type ItemState =
  | "saved"
  | "reused"
  | "conflict"
  | "failed"
  | "unchecked";

export interface ReportItem {
  error?: string;
  key: string;
  original: string;
  path: string;
  sha256?: string;
  size: number;
  state: ItemState;
  time?: number | null;
  verified?: boolean;
  video: boolean;
}

export interface Report {
  complete: boolean;
  created: number;
  id: string;
  items: ReportItem[];
  reason?: string;
  root: string;
  total: number;
}

export interface State {
  current: string;
  done: number;
  downloadedBytes: number;
  free: number;
  library?: {
    account: string;
    albums: Album[];
    consistent: boolean;
    timeline: number;
    unique: number;
  };
  paused: boolean;
  phase: string;
  problem: string;
  remembered: boolean;
  result?: Report;
  root: string;
  total: number;
  totalBytes: number;
}

export async function request<T = State>(
  mode: string,
  options: object = {}
): Promise<T> {
  const response = await fetch(
    `${window.__API_BASE_URL__ ?? env.VITE_SERVER_URL}/api/flyme`,
    {
      body: JSON.stringify({ mode, ...options }),
      headers: {
        "Content-Type": "application/json",
        "X-Flyme-App": window.__FLYME_KEY__ ?? "1",
      },
      method: "POST",
      signal: AbortSignal.timeout(mode === "choose" ? 600_000 : 15_000),
    }
  );
  const value = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  if (!response.ok) {
    throw new Error(value?.error ?? "本地服务没有完成这个操作，请重试。");
  }
  return value as T;
}

export function errorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return "本地服务响应超时，请重试。";
  }
  if (error instanceof TypeError) {
    return "无法连接本地服务，请确认应用仍在运行。";
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "操作没有完成，请重试。";
}

export function size(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 2 ** 30) {
    return `${new Intl.NumberFormat("zh-CN", {
      maximumFractionDigits: 1,
    }).format(bytes / 2 ** 20)} MB`;
  }
  return `${new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 1,
  }).format(bytes / 2 ** 30)} GB`;
}

export function count(value: number) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

/** 真实传输速率，来自服务端已处理字节的采样差值。 */
export function rate(bytesPerSecond: number) {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
    return "";
  }
  return `${size(bytesPerSecond)}/s`;
}

export function percent(done: number, total: number) {
  if (total <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

/** 报告的已落盘体积，来自真实条目。 */
export function reportBytes(report: Report) {
  return report.items.reduce((total, item) => total + item.size, 0);
}

export function when(value: number) {
  return new Date(value).toLocaleString("zh-CN", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
