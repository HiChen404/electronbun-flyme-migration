import { Button, Chip, ProgressBar, Spinner } from "@heroui/react";
import { Pause, Play, Square } from "@/components/icons";
import { count, rate as formatRate, percent, type State, size } from "../api";

import { TaskRing } from "./task-ring";
import type { Run } from "./types";
import { useTransferRate } from "./use-transfer-rate";

export function Progress({ state, run }: { state: State; run: Run }) {
  const restoring = state.phase.includes("恢复");
  const transferRate = useTransferRate(state.downloadedBytes, !state.paused);
  const byBytes = state.totalBytes > 0;
  const progress = byBytes
    ? percent(state.downloadedBytes, state.totalBytes)
    : percent(state.done, state.total);
  const known = byBytes || state.total > 0;

  return (
    <div className="space-y-6 py-1">
      <div className="flex items-start gap-3.5">
        {known ? (
          <TaskRing percent={progress} />
        ) : (
          <span className="flex size-10 items-center justify-center">
            <Spinner color="accent" size="lg" />
          </span>
        )}
        <div className="min-w-0">
          <h2
            aria-live="polite"
            className="font-semibold text-lg tracking-[-0.015em]"
          >
            {state.paused ? "已暂停" : state.phase}
          </h2>
          <p className="mt-1 truncate text-[12px] text-muted tabular-nums">
            {known
              ? `${count(state.done)} / ${count(state.total)} 项${
                  byBytes
                    ? ` · ${size(state.downloadedBytes)} / ${size(state.totalBytes)}`
                    : ""
                }`
              : "正在准备任务"}
            {transferRate > 0 ? ` · ${formatRate(transferRate)}` : ""}
          </p>
        </div>
      </div>

      <ProgressBar
        aria-label={state.phase}
        className="w-full"
        isIndeterminate={!known || state.paused}
        maxValue={100}
        value={progress}
      >
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>

      {state.current ? (
        <p className="truncate rounded-xl bg-surface-secondary px-3 py-2 text-[11px] text-muted">
          正在处理 {state.current}
        </p>
      ) : null}

      {state.library ? (
        <div className="space-y-2">
          <p className="text-[12px] text-foreground-secondary leading-6">
            暂停和停止会在当前文件处理完后生效，已经保存的文件会保留，下次可以继续补漏。
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Chip size="sm" variant="soft">
              可以离开这个页面
            </Chip>
          </div>
        </div>
      ) : (
        <p className="text-[12px] text-foreground-secondary leading-6">
          {restoring
            ? "正在使用本机保存的登录信息恢复会话，请稍候。"
            : "请在 Flyme 登录窗口中完成登录。窗口关闭后，应用会自动读取相册。"}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {state.library === undefined ? null : (
          <Button
            onPress={() => run(state.paused ? "continue" : "pause")}
            variant="secondary"
          >
            {state.paused ? (
              <Play className="size-4" />
            ) : (
              <Pause className="size-4" />
            )}
            {state.paused ? "继续下载" : "暂停"}
          </Button>
        )}
        <Button onPress={() => run("stop")} variant="tertiary">
          <Square className="size-4" />
          停止
        </Button>
      </div>
    </div>
  );
}
