import { useEffect, useRef, useState } from "react";

/**
 * 用服务端已处理字节的采样差值算真实速率。
 * 轮询间隔约 800ms，这里用指数平滑避免数字跳动。
 */
export function useTransferRate(downloaded: number, active: boolean) {
  const [rate, setRate] = useState(0);
  const sample = useRef({ at: Date.now(), bytes: downloaded });

  useEffect(() => {
    const now = Date.now();
    if (!active) {
      sample.current = { at: now, bytes: downloaded };
      setRate(0);
      return;
    }
    const elapsed = now - sample.current.at;
    const growth = downloaded - sample.current.bytes;
    if (elapsed < 250 || growth < 0) {
      return;
    }
    const next = (growth / elapsed) * 1000;
    sample.current = { at: now, bytes: downloaded };
    setRate((previous) => (previous > 0 ? previous * 0.6 + next * 0.4 : next));
  }, [active, downloaded]);

  return rate;
}
