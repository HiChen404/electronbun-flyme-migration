import { Button, Chip, ProgressBar, Skeleton } from "@heroui/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Clock, Pause, Play, Square } from "@/components/icons";
import {
  count,
  rate as formatRate,
  percent,
  type Report,
  reportBytes,
  type State,
  size,
  when,
} from "../../api";

import { Panel } from "../panel";
import { TaskRing } from "../task-ring";
import type { Run } from "../types";
import { useTransferRate } from "../use-transfer-rate";

export function RecentTasks({
  history,
  state,
  run,
}: {
  history?: Report[];
  state: State;
  run: Run;
}) {
  const navigate = useNavigate();
  const running = !!state.phase;
  const recent = history?.slice(0, 3) ?? [];

  return (
    <Panel
      action={
        <Button
          className="h-7 px-2 text-muted text-xs"
          onPress={() => navigate({ to: "/history" })}
          size="sm"
          variant="ghost"
        >
          查看全部
        </Button>
      }
      title="最近任务"
    >
      {running ? <Running run={run} state={state} /> : null}

      {history === undefined ? (
        <div className="space-y-2">
          {["a", "b"].map((key) => (
            <div className="flex items-center gap-3 py-1.5" key={key}>
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-40 rounded" />
                <Skeleton className="h-2.5 w-28 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : recent.length ? (
        <ul className="-mx-1 space-y-0.5">
          {recent.map((report) => (
            <li key={report.id}>
              <Link
                className="flex items-center gap-3 rounded-xl px-1 py-2 transition-colors duration-150 hover:bg-surface-secondary"
                search={{ id: report.id }}
                to="/reports"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Check className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-[13px]">
                    照片与视频备份
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted tabular-nums">
                    {count(report.total)} 个文件 · {size(reportBytes(report))} ·{" "}
                    {when(report.created)}
                  </span>
                </span>
                <Status report={report} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-2.5 py-3 text-muted text-xs">
          <span className="flex size-8 items-center justify-center rounded-full bg-surface-secondary">
            <Clock className="size-4" />
          </span>
          还没有备份记录。完成第一次备份后会显示在这里。
        </div>
      )}
    </Panel>
  );
}

function Running({ state, run }: { state: State; run: Run }) {
  const transferRate = useTransferRate(state.downloadedBytes, !state.paused);
  const byBytes = state.totalBytes > 0;
  const progress = byBytes
    ? percent(state.downloadedBytes, state.totalBytes)
    : percent(state.done, state.total);

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-secondary/60 px-3 py-3">
      <TaskRing percent={progress} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="truncate font-medium text-[13px]">
            {state.paused ? "已暂停" : state.phase}
          </p>
          <p className="text-[11px] text-muted tabular-nums">
            {byBytes
              ? `${size(state.downloadedBytes)} / ${size(state.totalBytes)}`
              : `${count(state.done)} / ${count(state.total)} 项`}
            {transferRate > 0 ? ` · ${formatRate(transferRate)}` : ""}
          </p>
        </div>
        <ProgressBar
          aria-label={state.phase}
          className="mt-2 w-full"
          isIndeterminate={!byBytes && state.total === 0}
          maxValue={100}
          value={progress}
        >
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <p className="mt-1.5 truncate text-[11px] text-muted tabular-nums">
          {count(state.done)} / {count(state.total)} 项
          {state.current ? ` · ${state.current}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          aria-label={state.paused ? "继续下载" : "暂停下载"}
          isIconOnly
          onPress={() => run(state.paused ? "continue" : "pause")}
          size="sm"
          variant="secondary"
        >
          {state.paused ? (
            <Play className="size-4" />
          ) : (
            <Pause className="size-4" />
          )}
        </Button>
        <Button
          aria-label="停止任务"
          isIconOnly
          onPress={() => run("stop")}
          size="sm"
          variant="tertiary"
        >
          <Square className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function Status({ report }: { report: Report }) {
  if (report.complete) {
    return (
      <Chip color="success" size="sm" variant="soft">
        已完成
      </Chip>
    );
  }
  if (report.reason) {
    return (
      <Chip color="danger" size="sm" variant="soft">
        已中断
      </Chip>
    );
  }
  return (
    <Chip color="warning" size="sm" variant="soft">
      待处理
    </Chip>
  );
}
