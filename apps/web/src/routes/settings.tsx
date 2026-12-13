import { Alert, AlertDialog, Button, Card, Chip, Spinner } from "@heroui/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

import { appVersion } from "@/app-config";
import {
  Database,
  Folder as FolderOpen,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash as Trash2,
  UserRound,
} from "@/components/icons";
import type { Report, State } from "@/features/migration/api";
import { PageHeader } from "@/features/migration/components/panel";
import type { Run } from "@/features/migration/components/types";
import { useMigration } from "@/features/migration/context";
import { type ThemeMode, useAppTheme } from "@/features/theme/theme-provider";

export const Route = createFileRoute("/settings")({ component: Settings });

function Settings() {
  const { state, history, loadHistory, pending, run } = useMigration();
  const busy = pending || !!state?.phase;

  useEffect(() => {
    if (!history) {
      loadHistory().catch(() => undefined);
    }
  }, [history, loadHistory]);

  if (!state && pending) {
    return (
      <div
        aria-live="polite"
        className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted"
      >
        <Spinner size="lg" />
        <p className="text-sm">正在读取设置…</p>
      </div>
    );
  }

  return (
    <div className="max-w-[860px]">
      <PageHeader
        description="账号、备份目录和本机数据都在这里管理。所有信息只保存在这台电脑上。"
        title="设置"
      />

      <div className="space-y-6">
        <Group title="Flyme 账号">
          <AccountRows busy={busy} run={run} state={state} />
        </Group>

        <Group title="备份目录">
          <LocationRows busy={busy} root={state?.root} run={run} />
        </Group>

        <Group title="外观">
          <AppearanceRows />
        </Group>

        <Group title="数据与存储">
          <DataRows busy={busy} history={history} run={run} />
        </Group>

        <Group title="关于">
          <AboutRows busy={busy} run={run} />
        </Group>
      </div>
    </div>
  );
}

function Group({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section>
      <h2 className="mb-2 px-1 font-medium text-[12px] text-muted">{title}</h2>
      <Card className="gap-0 overflow-hidden p-0">{children}</Card>
    </section>
  );
}

function Row({
  control,
  description,
  first = false,
  icon,
  title,
}: {
  control: ReactNode;
  description?: ReactNode;
  first?: boolean;
  icon?: ReactNode;
  title: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 ${
        first ? "" : "border-separator border-t"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-surface-secondary text-foreground-secondary">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="font-medium text-[13px]">{title}</p>
          {description ? (
            <div className="mt-0.5 text-[12px] text-muted leading-5">
              {description}
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {control}
      </div>
    </div>
  );
}

function AccountRows({
  state,
  busy,
  run,
}: {
  state?: State;
  busy: boolean;
  run: Run;
}) {
  const navigate = useNavigate();
  const connected = !!state?.library;
  const remembered = !!state?.remembered;
  const _account = state?.library?.account?.slice(0, 8);

  return (
    <Row
      control={
        connected ? (
          <>
            <Chip color="success" size="sm" variant="soft">
              已连接
            </Chip>
            <Button
              isDisabled={busy}
              onPress={() => run("logout")}
              size="sm"
              variant="secondary"
            >
              <LogOut className="size-4" />
              退出登录
            </Button>
          </>
        ) : remembered ? (
          <>
            <Button
              isDisabled={busy}
              onPress={() => run("restore")}
              size="sm"
              variant="secondary"
            >
              <RefreshCw className="size-4" />
              重试恢复
            </Button>
            <Button
              isDisabled={busy}
              onPress={() => run("logout")}
              size="sm"
              variant="tertiary"
            >
              清除
            </Button>
          </>
        ) : (
          <Button onPress={() => navigate({ to: "/" })} size="sm">
            去连接
          </Button>
        )
      }
      description={
        connected
          ? remembered
            ? "已保持登录，下次启动会自动恢复这个账号。"
            : "本次登录未保存，关闭应用后需要重新登录。"
          : remembered
            ? "登录信息已保存在本机，下次启动会自动恢复。"
            : "还没有连接 Flyme 账号。"
      }
      first
      icon={<UserRound className="size-4" />}
      title="登录状态"
    />
  );
}

function LocationRows({
  root,
  busy,
  run,
}: {
  root?: string;
  busy: boolean;
  run: Run;
}) {
  return (
    <>
      <Row
        control={
          <>
            <Button
              isDisabled={busy}
              onPress={() => run("choose", { keep: true })}
              size="sm"
              variant="secondary"
            >
              更改位置
            </Button>
            <Button
              isDisabled={busy || !root}
              onPress={() => run("open")}
              size="sm"
              variant="ghost"
            >
              <FolderOpen className="size-4" />
              打开
            </Button>
          </>
        }
        description={
          <span className="break-all font-mono text-[11px]">
            {root || "开始备份时选择保存位置"}
          </span>
        }
        first
        icon={<FolderOpen className="size-4" />}
        title="照片与视频"
      />
      <Row
        control={
          <Chip size="sm" variant="soft">
            待完成
          </Chip>
        }
        description="联系人、短信会放在单独的备份目录，具体结构在实现后补充。"
        icon={<Database className="size-4" />}
        title="其他数据"
      />
    </>
  );
}

function AppearanceRows() {
  const { resolvedTheme, setTheme, theme } = useAppTheme();
  const options: { icon: typeof Monitor; id: ThemeMode; label: string }[] = [
    { icon: Monitor, id: "system", label: "跟随系统" },
    { icon: Sun, id: "light", label: "浅色" },
    { icon: Moon, id: "dark", label: "深色" },
  ];

  return (
    <Row
      control={
        <div className="flex items-center gap-1 rounded-xl bg-surface-secondary p-1">
          {options.map((option) => (
            <Button
              className="h-7 gap-1.5 px-2.5 text-xs"
              key={option.id}
              onPress={() => setTheme(option.id)}
              size="sm"
              variant={theme === option.id ? "secondary" : "ghost"}
            >
              <option.icon className="size-3.5" />
              {option.label}
            </Button>
          ))}
        </div>
      }
      description={`当前显示为${
        resolvedTheme === "dark" ? "深色" : "浅色"
      }，选择会保存在本机。`}
      first
      icon={<Sun className="size-4" />}
      title="主题"
    />
  );
}

function DataRows({
  history,
  busy,
  run,
}: {
  history?: Report[];
  busy: boolean;
  run: Run;
}) {
  const navigate = useNavigate();

  return (
    <>
      <Row
        control={
          <Button
            onPress={() => navigate({ to: "/history" })}
            size="sm"
            variant="ghost"
          >
            查看记录
          </Button>
        }
        description={
          history
            ? `${history.length} 次任务保存在本机数据库中。`
            : "正在读取备份记录…"
        }
        first
        icon={<Database className="size-4" />}
        title="备份记录"
      />
      <Row
        control={<ClearHistoryDialog busy={busy} run={run} />}
        description="只删除本机任务记录，不删除已经导出的文件。"
        title="清除历史记录"
      />
      <Row
        control={<ClearDataDialog busy={busy} run={run} />}
        description="删除登录信息、备份历史、缓存和临时下载文件，已导出的照片不受影响。"
        title="清除所有本地数据"
      />
    </>
  );
}

function AboutRows({ busy, run }: { busy: boolean; run: Run }) {
  return (
    <>
      <Row
        control={
          <span className="font-medium text-[12px] text-muted tabular-nums">
            v{appVersion}
          </span>
        }
        description="社区工具，与魅族 / Flyme 官方无关。Flyme 是其权利人的商标。"
        first
        icon={<ShieldCheck className="size-4" />}
        title="Flyme Archive"
      />
      <div className="border-separator border-t px-5 py-4">
        <Alert status="accent">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>本地优先</Alert.Title>
            <Alert.Description>
              照片和登录信息不会上传到第三方服务器。需要彻底清理时，先在这里清除本地数据，再卸载应用。
            </Alert.Description>
          </Alert.Content>
        </Alert>
      </div>
      <Row
        control={<UninstallDialog busy={busy} run={run} />}
        description="会打开系统卸载器，选择「App and Data」可以一并清理本地数据。"
        title="卸载应用"
      />
    </>
  );
}

function ClearHistoryDialog({ busy, run }: { busy: boolean; run: Run }) {
  return (
    <AlertDialog>
      <Button isDisabled={busy} size="sm" variant="secondary">
        <Trash2 className="size-4" />
        清除历史记录
      </Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[440px]">
            <AlertDialog.CloseTrigger />
            <AlertDialog.Header>
              <AlertDialog.Icon status="warning">
                <Trash2 className="size-5" />
              </AlertDialog.Icon>
              <AlertDialog.Heading>清除全部备份记录？</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>
                只会删除本机任务记录，不会删除已经导出的文件。清除后，之前「保留两份」产生的副本可能无法自动识别。
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                取消
              </Button>
              <Button
                onPress={() => run("clear")}
                slot="close"
                variant="danger"
              >
                确认清除
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

function ClearDataDialog({ busy, run }: { busy: boolean; run: Run }) {
  return (
    <AlertDialog>
      <Button isDisabled={busy} size="sm" variant="danger-soft">
        <Trash2 className="size-4" />
        清除所有本地数据
      </Button>
      <AlertDialog.Backdrop variant="blur">
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[460px]">
            <AlertDialog.CloseTrigger />
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger">
                <Trash2 className="size-5" />
              </AlertDialog.Icon>
              <AlertDialog.Heading>清除所有本地数据？</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>
                会删除登录信息、备份历史、缓存和临时下载文件。已经导出的照片和视频不会被删除。
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                取消
              </Button>
              <Button
                onPress={() => run("clearData")}
                slot="close"
                variant="danger"
              >
                确认清除所有数据
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

function UninstallDialog({ busy, run }: { busy: boolean; run: Run }) {
  return (
    <AlertDialog>
      <Button isDisabled={busy} size="sm" variant="secondary">
        卸载 Flyme Archive…
      </Button>
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-[460px]">
            <AlertDialog.CloseTrigger />
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger" />
              <AlertDialog.Heading>卸载 Flyme Archive？</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>
                会打开系统卸载器。要同时清理登录信息和备份历史，请在卸载器中选择「App
                and Data」。
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                取消
              </Button>
              <Button onPress={() => run("uninstall")} slot="close">
                打开卸载器
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
