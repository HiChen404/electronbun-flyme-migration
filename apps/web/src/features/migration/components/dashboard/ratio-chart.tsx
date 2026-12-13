import { Cell, Pie, PieChart } from "recharts";

import { count } from "../../api";

const SIZE = 176;
const OUTER = 80;
const INNER = 62;

/** 照片 / 视频占比环。数据来自真实相册统计，没有数据时只画轨道。 */
export function RatioChart({
  photos,
  videos,
  total,
}: {
  photos: number;
  videos: number;
  total: number;
}) {
  const data = [
    { name: "照片", value: photos },
    { name: "视频", value: videos },
  ];

  return (
    <div
      aria-label={`共 ${count(total)} 个文件，其中照片 ${count(photos)} 个、视频 ${count(videos)} 个`}
      className="relative shrink-0"
      role="img"
      style={{ height: SIZE, width: SIZE }}
    >
      <PieChart
        accessibilityLayer={false}
        height={SIZE}
        margin={{ bottom: 0, left: 0, right: 0, top: 0 }}
        width={SIZE}
      >
        <Pie
          data={data}
          dataKey="value"
          endAngle={-270}
          innerRadius={INNER}
          isAnimationActive={false}
          outerRadius={OUTER}
          paddingAngle={1.5}
          startAngle={90}
          stroke="none"
        >
          <Cell fill="var(--accent)" />
          <Cell fill="var(--accent)" fillOpacity={0.34} />
        </Pie>
      </PieChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-semibold text-[26px] tabular-nums tracking-[-0.03em]">
          {count(total)}
        </span>
        <span className="mt-0.5 text-muted text-xs">个文件</span>
      </div>
    </div>
  );
}
