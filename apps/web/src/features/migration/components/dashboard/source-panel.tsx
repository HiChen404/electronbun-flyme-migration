import { Chip } from "@heroui/react";
import type { ReactNode } from "react";
import { Contact, Image, MessageSquare, Video } from "@/components/icons";
import { libraryTotals } from "../../albums";
import { count, type State, size } from "../../api";

import { Panel } from "../panel";

export function SourcePanel({
  library,
  onStart,
}: {
  library: NonNullable<State["library"]>;
  onStart: () => void;
}) {
  const totals = libraryTotals(library.albums, library.timeline);

  return (
    <Panel title="备份内容">
      <div className="grid grid-cols-2 gap-2">
        <Tile
          badge="可用"
          icon={<Image className="size-[18px]" />}
          meta={`${count(totals.photos)} 个`}
          onPress={onStart}
          title="照片"
        />
        <Tile
          badge="可用"
          icon={<Video className="size-[18px]" />}
          meta={`${count(totals.videos)} 个`}
          onPress={onStart}
          title="视频"
        />
        <Tile
          badge="待完成"
          disabled
          icon={<Contact className="size-[18px]" />}
          meta="后续版本支持"
          title="联系人"
        />
        <Tile
          badge="待完成"
          disabled
          icon={<MessageSquare className="size-[18px]" />}
          meta="后续版本支持"
          title="短信"
        />
      </div>
      <div className="mt-auto space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip size="sm" variant="soft">
            照片 + 视频
          </Chip>
          <Chip size="sm" variant="soft">
            共 {size(totals.bytes)}
          </Chip>
        </div>
        <p className="text-[11px] text-muted leading-5">
          下载以相册为单位，照片和视频会一起备份。联系人、短信暂不支持读取。
        </p>
      </div>
    </Panel>
  );
}

function Tile({
  badge,
  disabled = false,
  icon,
  meta,
  onPress,
  title,
}: {
  badge: "可用" | "待完成";
  disabled?: boolean;
  icon: ReactNode;
  meta: string;
  onPress?: () => void;
  title: string;
}) {
  const available = badge === "可用";

  return (
    <button
      className={[
        "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors duration-150",
        available
          ? "border-border bg-surface hover:bg-surface-secondary"
          : "cursor-default border-transparent bg-surface-secondary/70",
      ].join(" ")}
      disabled={disabled}
      onClick={onPress}
      type="button"
    >
      <span
        className={[
          "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
          available ? "bg-accent-soft text-accent" : "bg-default text-muted",
        ].join(" ")}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block font-medium text-[13px] ${
            available ? "" : "text-muted"
          }`}
        >
          {title}
        </span>
        <span className="mt-0.5 block text-[11px] text-muted leading-4">
          {meta}
        </span>
      </span>
      <Chip
        className="shrink-0"
        color={available ? "success" : "default"}
        size="sm"
        variant="soft"
      >
        {badge}
      </Chip>
    </button>
  );
}
