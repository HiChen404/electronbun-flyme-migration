import {
  Alert,
  Button,
  Checkbox,
  Chip,
  Disclosure,
  Separator,
} from "@heroui/react";
import { useState } from "react";
import { Download, Folder as FolderOpen, RefreshCw } from "@/components/icons";
import { notify } from "@/lib/notify";
import { count, type Report, type State, size } from "../api";

import type { Run } from "./types";

export function CurrentResult({
  state,
  run,
  onBack,
}: {
  state: State;
  run: Run;
  onBack: () => void;
}) {
  if (!state.result) {
    return null;
  }
  return (
    <div className="space-y-5">
      <Result connected key={state.result.id} report={state.result} run={run} />
      <Button onPress={onBack} variant="tertiary">
        返回相册
      </Button>
    </div>
  );
}

export function Result({
  report,
  run,
  connected,
  onResume,
}: {
  report: Report;
  run: Run;
  connected: boolean;
  onResume?: () => void;
}) {
  const conflicts = report.items.filter((item) => item.state === "conflict");
  const failed = report.items.filter((item) => item.state === "failed");
  const [copies, setCopies] = useState<string[]>([]);
  const verified = report.items.filter(
    (item) =>
      (item.state === "saved" || item.state === "reused") &&
      (item.verified ?? !!item.sha256)
  ).length;
  const saved = report.items.filter((item) => item.state === "saved").length;
  const reused = report.items.filter((item) => item.state === "reused").length;
  const pending = Math.max(
    0,
    report.total - verified - conflicts.length - failed.length
  );
  const missing = Math.max(0, report.total - report.items.length);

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
          <h2 className="font-semibold text-lg tracking-[-0.015em]">
            {report.complete ? "所选文件都已保存并核对" : "还有项目需要核对"}
          </h2>
          <p className="mt-1 text-[12px] text-muted tabular-nums">
            核对通过 {count(verified)} / {count(report.total)} 项 · 新下载{" "}
            {count(saved)} 项 · 已复用 {count(reused)} 项
          </p>
        </div>
        <Chip color={report.complete ? "success" : "warning"} variant="soft">
          {report.complete ? "已完成" : "待处理"}
        </Chip>
      </div>

      <p className="break-all rounded-xl bg-surface-secondary px-3 py-2 font-mono text-[11px] text-muted">
        {report.root}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="核对通过" value={count(verified)} />
        <Metric label="同名冲突" value={count(conflicts.length)} />
        <Metric label="下载失败" value={count(failed.length)} />
        <Metric label="待核对" value={count(pending)} />
      </div>

      {missing > 0 ? (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>报告不完整</Alert.Title>
            <Alert.Description>
              只记录了 {count(report.items.length)} / {count(report.total)}{" "}
              项。请重新补漏，或查看应用日志。
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {report.reason ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{report.reason}</Alert.Title>
          </Alert.Content>
        </Alert>
      ) : null}

      {failed.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border">
          <Disclosure>
            <Disclosure.Heading>
              <Button
                className="w-full justify-between rounded-none"
                slot="trigger"
                variant="ghost"
              >
                查看 {count(failed.length)} 个下载失败的文件
                <Disclosure.Indicator />
              </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body className="space-y-3 border-separator border-t px-4 py-3">
                {failed.map((item) => (
                  <div className="space-y-1" key={item.key}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-[13px]">
                        {item.original || item.path}
                      </span>
                      <span className="text-[11px] text-muted">
                        {size(item.size)}
                      </span>
                    </div>
                    {item.error ? (
                      <p className="text-[11px] text-danger">{item.error}</p>
                    ) : null}
                    <code className="block break-all text-[11px] text-muted">
                      {item.path}
                    </code>
                  </div>
                ))}
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        </div>
      ) : null}

      {conflicts.length > 0 ? (
        <div className="space-y-3">
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>
                有 {count(conflicts.length)} 个文件与本地同名，但内容不同
              </Alert.Title>
              <Alert.Description>
                勾选「保留两份」的文件会加上序号另存；没有勾选的文件会继续保留在记录中。本地原文件永远不会被覆盖。
              </Alert.Description>
            </Alert.Content>
          </Alert>

          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => setCopies(conflicts.map((item) => item.key))}
              size="sm"
              variant="secondary"
            >
              全部保留两份
            </Button>
            <Button onPress={() => setCopies([])} size="sm" variant="tertiary">
              全部暂不处理
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border">
            {conflicts.map((item, index) => (
              <div
                className={index > 0 ? "border-separator border-t" : undefined}
                key={item.key}
              >
                <Checkbox
                  className="w-full px-4 py-3"
                  isSelected={copies.includes(item.key)}
                  onChange={() =>
                    setCopies(
                      copies.includes(item.key)
                        ? copies.filter((key) => key !== item.key)
                        : [...copies, item.key]
                    )
                  }
                  variant="secondary"
                >
                  <Checkbox.Content className="w-full items-start gap-3">
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-medium text-[13px]">
                        {item.original || item.path}
                      </span>
                      <span className="text-[11px] text-muted">
                        {item.video ? "视频" : "照片"} · {size(item.size)}
                      </span>
                      <code className="break-all text-[11px] text-muted">
                        {item.path}
                      </code>
                    </span>
                  </Checkbox.Content>
                </Checkbox>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {connected ? null : (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>需要重新连接账号</Alert.Title>
            <Alert.Description>
              请先连接原来的 Flyme 账号，再从记录继续。
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Separator />

      <div className="flex flex-wrap gap-2">
        {connected ? (
          <Button
            onPress={() => {
              run("resume", { copies, id: report.id });
              onResume?.();
            }}
          >
            <RefreshCw className="size-4" />
            {copies.length ? "保留两份并继续" : "重新核对并补漏"}
          </Button>
        ) : (
          <Button onPress={() => run("login")}>重新连接账号</Button>
        )}
        {connected ? (
          <Button
            onPress={() => run("choose", { keep: true })}
            variant="secondary"
          >
            更改保存位置
          </Button>
        ) : null}
        <Button onPress={() => run("open")} variant="tertiary">
          <FolderOpen className="size-4" />
          打开文件夹
        </Button>
        <Button onPress={download} variant="ghost">
          <Download className="size-4" />
          导出报告
        </Button>
      </div>
      <p className="text-[11px] text-muted">
        导出的报告包含本机路径和文件名。分享前请先检查内容。
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-secondary px-3 py-2.5">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="mt-0.5 font-semibold text-lg tabular-nums">{value}</p>
    </div>
  );
}
