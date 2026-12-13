import { Button, Card, Spinner } from "@heroui/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ArrowLeft, Check, Images, PlugZap } from "@/components/icons";
import type { State } from "@/features/migration/api";
import { Choose } from "@/features/migration/components/choose";
import { Progress } from "@/features/migration/components/progress";
import { CurrentResult } from "@/features/migration/components/result";
import { useMigration } from "@/features/migration/context";

export const Route = createFileRoute("/photos")({ component: PhotoBackup });

const steps = ["连接账号", "选择相册", "下载文件", "核对结果"];
const verifyPhase = /复核|核对/u;

function PhotoBackup() {
  const navigate = useNavigate();
  const { state, pending, review, run, selected, setReview, setSelected } =
    useMigration();

  if (!state) {
    return pending ? <Loading /> : <NeedConnection />;
  }

  return (
    <>
      <div className="pb-6">
        <Button
          className="mb-3 h-7 gap-1.5 px-2 text-muted text-xs"
          onPress={() => navigate({ to: "/" })}
          size="sm"
          variant="ghost"
        >
          <ArrowLeft className="size-3.5" />
          返回备份中心
        </Button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-semibold text-[26px] tracking-[-0.025em]">
              照片与视频
            </h1>
            <p className="mt-1.5 text-[13px] text-foreground-secondary leading-6">
              按云端相册结构保存原图，不会覆盖本地已有文件。
            </p>
          </div>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Images className="size-5" />
          </span>
        </div>
      </div>

      {state.library ? (
        <PhotoFrame step={stepFor(state, review)}>
          {state.phase ? (
            <Progress run={run} state={state} />
          ) : state.result && review ? (
            <CurrentResult
              onBack={() => setReview(false)}
              run={run}
              state={state}
            />
          ) : (
            <Choose
              ids={selected ?? state.library.albums.map((album) => album.id)}
              onReview={state.result ? () => setReview(true) : undefined}
              onSelect={setSelected}
              run={run}
              state={state}
            />
          )}
        </PhotoFrame>
      ) : state.phase ? (
        <PhotoFrame step={stepFor(state, review)}>
          <Progress run={run} state={state} />
        </PhotoFrame>
      ) : (
        <NeedConnection />
      )}
    </>
  );
}

function PhotoFrame({ children, step }: { children: ReactNode; step: number }) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="grid lg:grid-cols-[224px_1fr]">
        <aside className="border-separator border-b bg-surface-secondary/50 px-4 py-5 lg:border-r lg:border-b-0">
          <ol className="space-y-1">
            {steps.map((text, index) => (
              <li
                aria-current={step === index ? "step" : undefined}
                className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] ${
                  step === index
                    ? "bg-surface font-medium shadow-surface"
                    : "text-muted"
                }`}
                key={text}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    index < step
                      ? "bg-accent-soft text-accent"
                      : step === index
                        ? "bg-accent text-accent-foreground"
                        : "border border-border text-muted"
                  }`}
                >
                  {index < step ? <Check className="size-3" /> : index + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </aside>
        <div className="min-w-0 p-5 sm:p-6">{children}</div>
      </div>
    </Card>
  );
}

function NeedConnection() {
  return (
    <Card className="items-center gap-4 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <PlugZap className="size-6" />
      </span>
      <div>
        <h2 className="font-semibold text-lg">先连接 Flyme 账号</h2>
        <p className="mt-1 text-[13px] text-muted">
          连接后就能读取相册并开始备份。
        </p>
      </div>
      <BackHomeButton />
    </Card>
  );
}

function BackHomeButton() {
  const navigate = useNavigate();
  return <Button onPress={() => navigate({ to: "/" })}>返回备份中心</Button>;
}

function Loading() {
  return (
    <div
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted"
    >
      <Spinner size="lg" />
      <p className="text-sm">正在准备照片备份…</p>
    </div>
  );
}

function stepFor(state: State, review: boolean) {
  if (state.phase) {
    if (verifyPhase.test(state.phase)) {
      return 3;
    }
    return state.library ? 2 : 0;
  }
  if (state.result && review) {
    return 3;
  }
  return state.library ? 1 : 0;
}
