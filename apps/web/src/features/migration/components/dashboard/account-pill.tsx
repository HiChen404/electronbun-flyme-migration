import { Button, Dropdown, Spinner } from "@heroui/react";
import { useNavigate } from "@tanstack/react-router";

import { Code } from "@/components/code";
import { ChevronDown, RefreshCw } from "@/components/icons";

import type { Run } from "../types";

export function AccountPill({
  account,
  busy,
  remembered,
  run,
}: {
  account?: string;
  busy: boolean;
  remembered: boolean;
  run: Run;
}) {
  const navigate = useNavigate();
  const connected = !!account;
  const initial = account?.slice(0, 1).toUpperCase() ?? "?";

  return (
    <Dropdown>
      <Dropdown.Trigger>
        <Button
          className="h-9 gap-2.5 rounded-full border border-border bg-surface pr-3 pl-1.5 text-[13px] shadow-surface"
          isDisabled={busy}
          variant="tertiary"
        >
          <span className="relative flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-[11px] text-accent">
            {initial}
            <span
              className={`absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-surface ${
                connected ? "bg-success" : "bg-muted"
              }`}
            />
          </span>
          {busy ? <Spinner color="current" size="sm" /> : null}
          <span className="font-medium">
            {connected
              ? "已登录 Flyme"
              : remembered
                ? "登录信息已保存"
                : "未连接 Flyme"}
          </span>
          <ChevronDown className="size-4 text-muted" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Popover className="min-w-[220px]">
        <Dropdown.Menu
          onAction={(key) => {
            if (key === "settings") {
              navigate({ to: "/settings" });
            }
            if (key === "refresh") {
              run("restore");
            }
            if (key === "logout") {
              run("logout");
            }
          }}
        >
          {account ? (
            <Dropdown.Item id="account" isDisabled textValue={account}>
              <span className="flex items-center gap-1.5 text-muted text-xs">
                账号 <Code>{account}</Code>
              </span>
            </Dropdown.Item>
          ) : null}
          <Dropdown.Item id="refresh" textValue="重新读取相册">
            <RefreshCw className="size-4" />
            重新读取相册
          </Dropdown.Item>
          <Dropdown.Item id="settings" textValue="账号设置">
            账号设置
          </Dropdown.Item>
          <Dropdown.Item id="logout" textValue="退出登录" variant="danger">
            <span data-slot="label">退出登录</span>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
