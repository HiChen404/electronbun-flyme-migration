import { Card } from "@heroui/react";
import type { ReactNode } from "react";

/** 统一的区块容器：一个标题行 + 内容，避免卡片里再套卡片。 */
export function Panel({
  action,
  children,
  className = "",
  description,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: string;
  title?: string;
}) {
  return (
    <Card className={`gap-3.5 p-5 ${className}`}>
      {title || action ? (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-semibold text-[15px] tracking-[-0.01em]">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-muted text-xs">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </Card>
  );
}

export function PageHeader({
  children,
  title,
  description,
  action,
}: {
  children?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 pb-6">
      <div>
        <h1 className="font-semibold text-[26px] tracking-[-0.025em]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-foreground-secondary leading-6">
          {description}
        </p>
        {children}
      </div>
      {action}
    </div>
  );
}
