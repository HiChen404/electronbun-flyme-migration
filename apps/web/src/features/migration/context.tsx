import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { notify } from "@/lib/notify";
import { count, errorMessage, type Report, request, type State } from "./api";
import type { Run, Selected } from "./components/types";

interface MigrationContextValue {
  error: string;
  history?: Report[];
  historyLoading: boolean;
  loadHistory: () => Promise<void>;
  pending: boolean;
  review: boolean;
  run: Run;
  selected: Selected;
  setReview: (value: boolean) => void;
  setSelected: (value: Selected) => void;
  state?: State;
}

const MigrationContext = createContext<MigrationContextValue | undefined>(
  undefined
);

function notifyAction(mode: string) {
  if (mode === "login") {
    notify.success("已连接 Flyme 账号", "正在读取云端相册");
    return;
  }
  if (mode === "logout" || mode === "disconnect") {
    notify.success("已退出登录");
    return;
  }
  if (mode === "clear") {
    notify.success("已清除备份记录");
    return;
  }
  if (mode === "clearData") {
    notify.success("已清除本地数据", "已经导出的照片和视频不受影响");
  }
}

function notifyFinished(report: Report) {
  if (report.complete) {
    notify.success("备份完成", `${count(report.total)} 个文件都已保存并核对`);
    return;
  }
  notify.warning("任务已结束，仍有待处理项", "可以在备份报告里查看明细");
}

export function MigrationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>();
  const [history, setHistory] = useState<Report[]>();
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(true);
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<Selected>();
  const serial = useRef(0);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const result = await request<{ history: Report[] }>("history");
      setHistory(result.history);
      setError("");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const run = useCallback(
    async (mode: string, options: object = {}) => {
      if (mode === "history") {
        await loadHistory();
        return;
      }
      const generation = serial.current + 1;
      serial.current = generation;
      setPending(true);
      setError("");
      try {
        const next = await request(mode, options);
        if (generation !== serial.current) {
          return;
        }
        setState(next);
        notifyAction(mode);
        if (
          mode === "login" ||
          mode === "disconnect" ||
          mode === "logout" ||
          mode === "clear" ||
          mode === "clearData" ||
          mode === "start" ||
          mode === "resume"
        ) {
          setHistory(undefined);
        }
        setReview(true);
        if (
          mode === "login" ||
          mode === "restore" ||
          mode === "disconnect" ||
          mode === "logout" ||
          mode === "clearData"
        ) {
          setSelected(undefined);
        }
      } catch (cause) {
        if (generation === serial.current) {
          setError(errorMessage(cause));
        }
      } finally {
        if (generation === serial.current) {
          setPending(false);
        }
      }
    },
    [loadHistory]
  );

  useEffect(() => {
    run("restore").catch(() => undefined);
  }, [run]);

  const phase = state?.phase ?? "";
  useEffect(() => {
    if (!phase) {
      return;
    }
    let active = true;
    let timer: number | undefined;
    async function refresh() {
      try {
        const next = await request("status");
        if (!active) {
          return;
        }
        setState(next);
        setError("");
        if (!next.phase) {
          loadHistory().catch(() => undefined);
          if (next.result) {
            notifyFinished(next.result);
          }
          return;
        }
      } catch {
        if (active) {
          setError("正在重新连接本地服务…");
        }
      }
      if (active) {
        timer = window.setTimeout(refresh, 800);
      }
    }
    refresh();
    return () => {
      active = false;
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [loadHistory, phase]);

  const value = useMemo<MigrationContextValue>(
    () => ({
      error,
      history,
      historyLoading,
      loadHistory,
      pending,
      review,
      run,
      selected,
      setReview,
      setSelected,
      state,
    }),
    [
      error,
      history,
      historyLoading,
      loadHistory,
      pending,
      review,
      run,
      selected,
      state,
    ]
  );

  return (
    <MigrationContext.Provider value={value}>
      {children}
    </MigrationContext.Provider>
  );
}

export function useMigration() {
  const value = useContext(MigrationContext);
  if (!value) {
    throw new Error("useMigration must be used inside MigrationProvider");
  }
  return value;
}
