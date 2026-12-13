import type { ReactNode } from "react";

import { Image, Video } from "@/components/icons";
import { libraryTotals } from "../../albums";
import { count, type State, size } from "../../api";

import { Panel } from "../panel";
import { RatioChart } from "./ratio-chart";

export function LibraryPanel({
  library,
}: {
  library: NonNullable<State["library"]>;
}) {
  const totals = libraryTotals(library.albums, library.timeline);

  return (
    <Panel title="可备份的数据">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
        <RatioChart
          photos={totals.photos}
          total={library.timeline}
          videos={totals.videos}
        />
        <dl className="w-full flex-1 space-y-3.5">
          <Row
            icon={<Image className="size-[18px]" />}
            label="照片"
            value={`${count(totals.photos)} 个`}
          />
          <Row
            icon={<Video className="size-[18px]" />}
            label="视频"
            value={`${count(totals.videos)} 个`}
          />
        </dl>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 border-separator border-t pt-3.5 text-[11px] text-muted">
        <Stat label="云端总数" value={count(library.timeline)} />
        <Stat label="去重后" value={count(library.unique)} />
        <Stat label="预计体积" value={size(totals.bytes)} />
        <Stat label="相册" value={`${count(totals.albums)} 个`} />
      </div>
    </Panel>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
        {icon}
      </span>
      <dt className="text-[13px] text-foreground-secondary">{label}</dt>
      <dd className="ml-auto font-medium text-[13px] tabular-nums">{value}</dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      {label}
      <b className="font-medium text-foreground-secondary tabular-nums">
        {value}
      </b>
    </span>
  );
}
