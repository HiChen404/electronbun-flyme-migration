import { Button, Tooltip } from "@heroui/react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";

import { appVersion, repositoryUrl } from "@/app-config";
import {
  ClipboardList,
  FileText,
  GitHub,
  Help,
  House,
  Settings,
} from "@/components/icons";

import { GuideDialog } from "./guide";

const items = [
  { icon: House, label: "备份中心", to: "/" },
  { icon: ClipboardList, label: "任务记录", to: "/history" },
  { icon: FileText, label: "备份报告", to: "/reports" },
  { icon: Settings, label: "设置", to: "/settings" },
] as const;

export function Sidebar() {
  const path = useRouterState({ select: (router) => router.location.pathname });
  const [guide, setGuide] = useState(false);

  function isActive(to: string) {
    if (to === "/") {
      return path === "/" || path.startsWith("/photos");
    }
    return path.startsWith(to);
  }

  return (
    <aside className="flex w-56 shrink-0 flex-col border-separator border-r bg-sidebar">
      <div className="flex h-14 items-center gap-2.5 px-5">
        <img
          alt=""
          className="size-7 rounded-[7px]"
          height={28}
          src="/icon.svg"
          width={28}
        />
        <span className="font-semibold text-[15px] tracking-[-0.01em]">
          Flyme Archive
        </span>
      </div>

      <nav aria-label="主导航" className="flex flex-col gap-0.5 px-3 pt-2">
        {items.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={[
                "flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors duration-150",
                active
                  ? "bg-accent-soft font-medium text-accent"
                  : "text-foreground-secondary hover:bg-surface-hover hover:text-foreground",
              ].join(" ")}
              key={item.to}
              to={item.to}
            >
              <item.icon className="size-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-1 px-3 pb-4">
        <span className="mr-auto pl-1 font-medium text-[11px] text-muted tabular-nums">
          v{appVersion}
        </span>
        {repositoryUrl ? (
          <Button
            aria-label="打开 GitHub 仓库"
            className="size-8 text-muted"
            onPress={() => window.open(repositoryUrl, "_blank", "noreferrer")}
            size="sm"
            variant="ghost"
          >
            <GitHub className="size-[18px]" />
          </Button>
        ) : null}
        <Tooltip delay={500}>
          <Tooltip.Trigger>
            <Button
              aria-label="使用指南"
              className="size-8 text-muted"
              onPress={() => setGuide(true)}
              size="sm"
              variant="ghost"
            >
              <Help className="size-[18px]" />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>使用指南</Tooltip.Content>
        </Tooltip>
        <GuideDialog onOpenChange={setGuide} open={guide} />
      </div>
    </aside>
  );
}
