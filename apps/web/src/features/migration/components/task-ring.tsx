import { ProgressCircle } from "@heroui/react";

/** 任务完成度环，用 HeroUI 的 ProgressCircle，不自己画弧线。 */
export function TaskRing({ percent }: { percent: number }) {
  return (
    <div className="relative size-11 shrink-0">
      <ProgressCircle
        aria-label={`已完成 ${percent}%`}
        className="size-11"
        maxValue={100}
        value={percent}
      >
        <ProgressCircle.Track className="size-11 -rotate-90">
          <ProgressCircle.TrackCircle />
          <ProgressCircle.FillCircle />
        </ProgressCircle.Track>
      </ProgressCircle>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-medium text-[11px] tabular-nums">
        {percent}%
      </span>
    </div>
  );
}
