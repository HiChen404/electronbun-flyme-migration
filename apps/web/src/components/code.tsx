import type { ReactNode } from "react";

/** 行内代码：路径、账号标识、算法名等需要「原样读出」的短内容。 */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-[5px] bg-surface-secondary px-1.5 py-0.5 font-mono text-[11px] text-foreground-secondary">
      {children}
    </code>
  );
}
