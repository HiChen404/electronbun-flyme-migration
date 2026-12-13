import { Button, Card, Chip, Spinner } from "@heroui/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardList } from "@/components/icons";
import {
  count,
  type Report,
  reportBytes,
  size,
  when,
} from "@/features/migration/api";
import { PageHeader } from "@/features/migration/components/panel";
import { useMigration } from "@/features/migration/context";

export const Route = createFileRoute("/history")({ component: Tasks });

type Filter = "all" | "complete" | "pending" | "interrupted";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "complete", label: "已完成" },
  { id: "pending", label: "待处理" },
  { id: "interrupted", label: "已中断" },
];

function stateOf(report: Report) {
  if (report.complete) {
    return "complete" as const;
  }
  if (report.reason) {
    return "interrupted" as const;
  }
  return "pending" as const;
}

function Tasks() {
  const { history, historyLoading, loadHistory, state } = useMigration();
  const [filter, setFilter] = useState<Filter>("all");
  const navigate = useNavigate();

  useEffect(() => {
    if (!history) {
      loadHistory().catch(() => undefined);
    }
  }, [history, loadHistory]);

  const visible = useMemo(() => {
    const all = history ?? [];
    return filter === "all"
      ? all
      : all.filter((report) => stateOf(report) === filter);
  }, [filter, history]);

  return (
    <>
      <PageHeader
        description="完成或中断的任务都在这里。下载的文件不会被删除，随时可以回到报告继续补漏。"
        title="任务记录"
      />

      <div className="flex flex-wrap items-center gap-1.5 pb-4">
        {filters.map((item) => (
          <Button
            className="h-8 px-3 text-xs"
            key={item.id}
            onPress={() => setFilter(item.id)}
            size="sm"
            variant={filter === item.id ? "secondary" : "ghost"}
          >
            {item.label}
            {item.id === "all" && history ? ` ${history.length}` : ""}
          </Button>
        ))}
        {historyLoading ? (
          <span className="ml-1 flex items-center gap-1.5 text-muted text-xs">
            <Spinner size="sm" />
            正在刷新
          </span>
        ) : null}
      </div>

      {history === undefined ? (
        <Card className="gap-2 py-4">
          {["a", "b", "c"].map((key) => (
            <div className="flex items-center gap-3 py-2" key={key}>
              <span className="size-8 rounded-full bg-surface-secondary" />
              <span className="h-3 flex-1 rounded bg-surface-secondary" />
              <span className="h-3 w-20 rounded bg-surface-secondary" />
            </div>
          ))}
        </Card>
      ) : visible.length ? (
        <Card className="gap-0 p-1.5">
          <ul>
            {visible.map((report, index) => (
              <li key={report.id}>
                {index > 0 ? <div className="mx-2 h-px bg-separator" /> : null}
                <Link
                  className="flex items-center gap-3.5 rounded-xl px-3 py-3 transition-colors duration-150 hover:bg-surface-secondary"
                  search={{ id: report.id }}
                  to="/reports"
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                      report.complete
                        ? "bg-accent-soft text-accent"
                        : "bg-surface-tertiary text-muted"
                    }`}
                  >
                    {report.complete ? (
                      <Check className="size-4" />
                    ) : (
                      <ClipboardList className="size-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-[13px]">
                      照片与视频备份
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted tabular-nums">
                      {count(report.total)} 个文件 · {size(reportBytes(report))}{" "}
                      · {when(report.created)}
                    </span>
                  </span>
                  <Status report={report} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="items-center gap-3 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-surface-secondary text-muted">
            <ClipboardList className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold text-[15px]">
              {history.length ? "没有符合筛选的任务" : "还没有备份记录"}
            </h2>
            <p className="mt-1 text-muted text-xs">
              {history.length
                ? "换一个筛选条件看看。"
                : "完成第一次备份后，任务结果会保存在这里。"}
            </p>
          </div>
          {history.length ? null : (
            <Button onPress={() => navigate({ to: "/" })} size="sm">
              返回备份中心
            </Button>
          )}
        </Card>
      )}

      {state?.phase ? (
        <p className="mt-4 text-muted text-xs">
          当前有任务正在运行，可以在备份中心查看进度。
        </p>
      ) : null}
    </>
  );
}

function Status({ report }: { report: Report }) {
  const value = stateOf(report);
  if (value === "complete") {
    return (
      <Chip color="success" size="sm" variant="soft">
        已完成
      </Chip>
    );
  }
  if (value === "interrupted") {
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
