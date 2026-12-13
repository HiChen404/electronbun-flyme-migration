import { Spinner } from "@heroui/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

import type { Report, State } from "../features/migration/api";
import { AccountPill } from "../features/migration/components/dashboard/account-pill";
import { AlbumPanel } from "../features/migration/components/dashboard/albums";
import { Capabilities } from "../features/migration/components/dashboard/capabilities";
import { Hero } from "../features/migration/components/dashboard/hero";
import { LibraryPanel } from "../features/migration/components/dashboard/library-panel";
import { RecentTasks } from "../features/migration/components/dashboard/recent";
import { SourcePanel } from "../features/migration/components/dashboard/source-panel";
import { Login } from "../features/migration/components/login";
import { Progress } from "../features/migration/components/progress";
import type { Run } from "../features/migration/components/types";
import { useMigration } from "../features/migration/context";

export const Route = createFileRoute("/")({ component: BackupCenter });

type ConnectedState = State & { library: NonNullable<State["library"]> };

function BackupCenter() {
  const { state, history, loadHistory, pending, run, selected, setSelected } =
    useMigration();
  const account = state?.library?.account;

  useEffect(() => {
    if (account) {
      loadHistory().catch(() => undefined);
    }
  }, [account, loadHistory]);

  if (!state) {
    return pending ? <Loading /> : <Connect remembered={false} run={run} />;
  }

  if (state.phase && !state.library) {
    return (
      <Connect remembered={!!state.remembered} run={run}>
        <Progress run={run} state={state} />
      </Connect>
    );
  }

  if (!state.library) {
    return <Connect remembered={!!state.remembered} run={run} />;
  }

  return (
    <Dashboard
      history={history}
      onSelect={setSelected}
      run={run}
      selected={selected}
      state={state as ConnectedState}
    />
  );
}

function Dashboard({
  state,
  history,
  selected,
  onSelect,
  run,
}: {
  state: ConnectedState;
  history?: Report[];
  selected?: number[];
  onSelect: (value: number[] | undefined) => void;
  run: Run;
}) {
  const navigate = useNavigate();
  const busy = !!state.phase;
  const ids = selected ?? state.library.albums.map((album) => album.id);
  const start = () => navigate({ to: "/photos" });

  return (
    <>
      <div className="pb-6">
        <AccountPill
          account={state.library.account}
          busy={busy}
          remembered={!!state.remembered}
          run={run}
        />
      </div>

      <Hero busy={busy} onStart={start} />

      <div className="space-y-5">
        <Capabilities />

        <div className="grid gap-5 xl:grid-cols-[1.05fr_1fr]">
          <LibraryPanel library={state.library} />
          <SourcePanel library={state.library} onStart={start} />
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
          <RecentTasks history={history} run={run} state={state} />
          <AlbumPanel
            albums={state.library.albums}
            busy={busy}
            ids={ids}
            onRefresh={() => run("restore")}
            onSelect={onSelect}
            onStart={start}
          />
        </div>
      </div>
    </>
  );
}

function Connect({
  run,
  remembered,
  children,
}: {
  run: Run;
  remembered: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-[520px] rounded-2xl border border-border bg-surface p-6 shadow-surface sm:p-8">
        {children ?? <Login remembered={remembered} run={run} />}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted"
    >
      <Spinner size="lg" />
      <p className="text-sm">正在准备备份中心…</p>
    </div>
  );
}
