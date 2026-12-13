import { Button, Card, Spinner } from "@heroui/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { FileText } from "@/components/icons";
import {
  count,
  type Report,
  reportBytes,
  size,
  when,
} from "@/features/migration/api";
import { PageHeader } from "@/features/migration/components/panel";
import { ReportDetail } from "@/features/migration/components/report-detail";
import { useMigration } from "@/features/migration/context";

export const Route = createFileRoute("/reports")({
  validateSearch: (search: Record<string, unknown>): { id?: string } => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  component: Reports,
});

function Reports() {
  const { history, loadHistory, state, run } = useMigration();
  const { id } = Route.useSearch();
  const navigate = useNavigate();

  useEffect(() => {
    if (!history) {
      loadHistory().catch(() => undefined);
    }
  }, [history, loadHistory]);

  const current = history?.find((report) => report.id === id) ?? history?.[0];
  const connected = !!state?.library;

  function resume(report: Report) {
    run("resume", { copies: [], id: report.id });
    navigate({ to: "/photos" });
  }

  return (
    <>
      <PageHeader
        description="每次任务的完整清单和校验结果，都保存在本机。报告不会上传到任何服务器。"
        title="备份报告"
      />

      {history === undefined ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2.5 text-muted text-sm">
          <Spinner size="sm" />
          正在读取报告…
        </div>
      ) : history.length === 0 ? (
        <Card className="items-center gap-3 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-surface-secondary text-muted">
            <FileText className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold text-[15px]">还没有备份报告</h2>
            <p className="mt-1 text-muted text-xs">
              完成第一次备份后，报告会出现在这里。
            </p>
          </div>
          <Button onPress={() => navigate({ to: "/" })} size="sm">
            返回备份中心
          </Button>
        </Card>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[252px_1fr]">
          <nav aria-label="报告列表" className="space-y-1">
            {history.map((report) => {
              const active = current?.id === report.id;
              return (
                <button
                  className={[
                    "flex w-full flex-col gap-0.5 rounded-xl border px-3 py-2.5 text-left transition-colors duration-150",
                    active
                      ? "border-border bg-surface shadow-surface"
                      : "border-transparent hover:bg-surface-hover",
                  ].join(" ")}
                  key={report.id}
                  onClick={() =>
                    navigate({ search: { id: report.id }, to: "/reports" })
                  }
                  type="button"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${
                        report.complete
                          ? "bg-success"
                          : report.reason
                            ? "bg-danger"
                            : "bg-warning"
                      }`}
                    />
                    <span className="font-medium text-[13px]">
                      照片与视频备份
                    </span>
                  </span>
                  <span className="pl-3.5 text-[11px] text-muted tabular-nums">
                    {when(report.created)}
                  </span>
                  <span className="pl-3.5 text-[11px] text-muted tabular-nums">
                    {count(report.total)} 个文件 · {size(reportBytes(report))}
                  </span>
                </button>
              );
            })}
          </nav>

          <Card className="p-5">
            {current ? (
              <ReportDetail
                canOpen={!!state?.root && current.root === state.root}
                connected={connected}
                key={current.id}
                onResume={resume}
                report={current}
                run={run}
              />
            ) : null}
          </Card>
        </div>
      )}
    </>
  );
}
