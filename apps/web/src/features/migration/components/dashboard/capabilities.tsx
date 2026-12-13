import {
  CheckCheck,
  FolderTree,
  RotateCw,
  ShieldCheck,
} from "@/components/icons";

const items = [
  { description: "不修改云端数据", icon: ShieldCheck, title: "只读访问" },
  { description: "可重复运行，自动补缺", icon: RotateCw, title: "断点续传" },
  {
    description: "云端 MD5 + 本地 SHA-256",
    icon: CheckCheck,
    title: "完整校验",
  },
  {
    description: "保留相册层级与原文件名",
    icon: FolderTree,
    title: "结构保存",
  },
];

export function Capabilities() {
  return (
    <section
      aria-label="备份能力"
      className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => (
        <div
          className="flex items-center gap-3 bg-surface px-5 py-4"
          key={item.title}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
            <item.icon className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-[13px]">{item.title}</p>
            <p className="mt-0.5 truncate text-muted text-xs">
              {item.description}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
