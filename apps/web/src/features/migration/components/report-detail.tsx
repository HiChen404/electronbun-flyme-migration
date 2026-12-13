import { Alert, Button, Chip, SearchField, Separator } from "@heroui/react";
import { useMemo, useState } from "react";
import { Code } from "@/components/code";
import {
  Copy,
  Download,
  Folder as FolderOpen,
  RefreshCw,
} from "@/components/icons";
import { copyText } from "@/lib/clipboard";
import { notify } from "@/lib/notify";
import {
  count,
  type Report,
  type ReportItem,
  reportBytes,
  size,
  when,
} from "../api";

import type { Run } from "./types";

const labels: Record<ReportItem["state"], string> = {
  conflict: "同名冲突",
  failed: "下载失败",
  reused: "已复用",
  saved: "新下载",
  unchecked: "待核对",
};

const colors: Record<
  ReportItem["state"],
  "success" | "warning" | "danger" | "default" | "accent"
> = {
  conflict: "warning",
  failed: "danger",
  reused: "accent",
  saved: "success",
  unchecked: "default",
};

const step = 100;

export function ReportDetail({
  canOpen,
  connected,
  onResume,
  report,
  run,
}: {
  canOpen: boolean;
  connected: boolean;
  onResume?: (report: Report) => void;
  report: Report;
  run: Run;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(step);

  const stats = useMemo(() => {
    const saved = report.items.filter((item) => item.state === "saved").length;
    const reused = report.items.filter(
      (item) => item.state === "reused"
    ).length;
    const conflict = report.items.filter(
      (item) => item.state === "conflict"
    ).length;
    const failed = report.items.filter(
      (item) => item.state === "failed"
    ).length;
    const verified = report.items.filter(
      (item) =>
        (item.state === "saved" || item.state === "reused") &&
        (item.verified ?? !!item.sha256)
    ).length;
    return {
      conflict,
      failed,
      pending: Math.max(0, report.total - verified - conflict - failed),
      reused,
      saved,
      verified,
    };
  }, [report]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const items = needle
      ? report.items.filter(
          (item) =>
            item.original.toLowerCase().includes(needle) ||
            item.path.toLowerCase().includes(needle)
        )
      : report.items;
    return items.map((item) => ({ ...item, id: item.key }));
  }, [query, report]);

  const overflow = rows.length - limit;

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" })
    );
    link.download = `Flyme-${report.id}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify.success("报告已导出", `Flyme-${report.id}.json`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-semibold text-lg tracking-[-0.015em]">
              照片与视频备份
            </h2>
            <Chip
              color={report.complete ? "success" : "warning"}
              size="sm"
              variant="soft"
            >
              {report.complete ? "已完成" : report.reason ? "已中断" : "待处理"}
            </Chip>
          </div>
          <p className="mt-1 text-muted text-xs tabular-nums">
            {when(report.created)} · {count(report.total)} 个文件 ·{" "}
            {size(reportBytes(report))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {canOpen ? (
            <Button onPress={() => run("open")} size="sm" variant="secondary">
              <FolderOpen className="size-4" />
              打开文件夹
            </Button>
          ) : null}
          <Button onPress={download} size="sm" variant="ghost">
            <Download className="size-4" />
            导出 JSON
          </Button>
        </div>
      </div>

      <p className="break-all rounded-xl bg-surface-secondary px-3 py-2 font-mono text-[11px] text-muted">
        {report.root}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <Metric label="核对通过" value={count(stats.verified)} />
        <Metric label="新下载" value={count(stats.saved)} />
        <Metric label="已复用" value={count(stats.reused)} />
        <Metric label="同名冲突" tone="warning" value={count(stats.conflict)} />
        <Metric label="下载失败" tone="danger" value={count(stats.failed)} />
        <Metric label="待核对" tone="muted" value={count(stats.pending)} />
      </div>

      {report.reason ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{report.reason}</Alert.Title>
          </Alert.Content>
        </Alert>
      ) : null}

      {report.complete ? null : (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>这次任务还有未完成的部分</Alert.Title>
            <Alert.Description>
              重新连接账号后可以再核对云端清单，只补下载缺失的文件。已经校验通过的文件不会重复下载。
            </Alert.Description>
          </Alert.Content>
          {connected && onResume ? (
            <Button onPress={() => onResume(report)} size="sm">
              <RefreshCw className="size-4" />
              补漏
            </Button>
          ) : null}
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-[13px]">文件清单</p>
        <SearchField
          aria-label="搜索文件"
          className="w-full sm:w-64"
          onChange={setQuery}
          value={query}
          variant="secondary"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="搜索文件名或路径" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>

      {rows.length ? (
        <>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="bg-surface-secondary/60 text-[11px] text-muted">
                  <th className="w-[46%] px-4 py-2.5 font-medium">文件</th>
                  <th className="w-[16%] px-2 py-2.5 font-medium">状态</th>
                  <th className="w-[14%] px-2 py-2.5 font-medium">大小</th>
                  <th className="px-4 py-2.5 font-medium">SHA-256</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, limit).map((item) => (
                  <tr
                    className="border-separator border-t align-top"
                    key={item.id}
                  >
                    <td className="px-4 py-2.5">
                      <span className="block truncate font-medium text-[13px]">
                        {item.original || item.path.split("/").pop()}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted">
                        {item.path}
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <Chip color={colors[item.state]} size="sm" variant="soft">
                        {labels[item.state]}
                      </Chip>
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="text-[12px] tabular-nums">
                        {size(item.size)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Hash value={item.sha256} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {overflow > 0 ? (
            <div className="flex justify-center">
              <Button
                onPress={() => setLimit((value) => value + step)}
                size="sm"
                variant="secondary"
              >
                再显示 {Math.min(step, overflow)} 条（还有 {overflow} 条）
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="rounded-xl border border-border border-dashed py-10 text-center">
          <p className="font-medium text-sm">
            {report.items.length ? "没有匹配的文件" : "这份报告还没有文件记录"}
          </p>
          <p className="mt-1 text-muted text-xs">
            {report.items.length
              ? "换一个关键词试试。"
              : "任务中断时会保留已经处理完的条目。"}
          </p>
        </div>
      )}

      <Separator />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip size="sm" variant="soft">
            只在本机
          </Chip>
          <Chip size="sm" variant="soft">
            不含 Cookie 与下载链接
          </Chip>
        </div>
        <p className="text-[11px] text-muted leading-5">
          报告包含本机路径和校验值。云端 <Code>MD5</Code>{" "}
          只用于下载时比对，不写入报告；
          <Code>SHA-256</Code> 是落盘后在本机计算的校验值。
        </p>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "muted" | "warning" | "danger";
}) {
  const color =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning"
        : tone === "muted"
          ? "text-foreground-secondary"
          : "";
  return (
    <div className="rounded-xl bg-surface-secondary px-3 py-2.5">
      <p className="text-[11px] text-muted">{label}</p>
      <p
        className={`mt-0.5 font-semibold text-lg tabular-nums ${color}`.trim()}
      >
        {value}
      </p>
    </div>
  );
}

function Hash({ value }: { value?: string }) {
  if (!value) {
    return <span className="text-[11px] text-muted">—</span>;
  }

  async function copy() {
    const copied = await copyText(value ?? "");
    if (copied) {
      notify.success("已复制 SHA-256");
    } else {
      notify.warning("复制失败", "请手动选中校验值复制");
    }
  }

  return (
    <span className="flex items-center gap-1">
      <code className="font-mono text-[11px] text-muted" title={value}>
        {value.slice(0, 12)}…
      </code>
      <Button
        aria-label="复制 SHA-256"
        className="size-6 text-muted"
        isIconOnly
        onPress={copy}
        size="sm"
        variant="ghost"
      >
        <Copy className="size-3.5" />
      </Button>
    </span>
  );
}
