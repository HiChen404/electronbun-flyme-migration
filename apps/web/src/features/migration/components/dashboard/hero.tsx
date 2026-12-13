import { Button, Chip } from "@heroui/react";
import { useState } from "react";

import { Cloud, Help } from "@/components/icons";

import { GuideDialog } from "../guide";

export function Hero({
  busy,
  onStart,
}: {
  busy: boolean;
  onStart: () => void;
}) {
  const [guide, setGuide] = useState(false);

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] lg:block"
        style={{ opacity: "var(--hero-arc-opacity)" }}
      >
        <svg
          aria-hidden="true"
          className="h-full w-full"
          preserveAspectRatio="none"
          role="presentation"
          viewBox="0 0 600 320"
        >
          <defs>
            <linearGradient id="hero-arc" x1="1" x2="0.1" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.13" />
              <stop
                offset="55%"
                stopColor="var(--accent)"
                stopOpacity="0.055"
              />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M600 0 L600 320 L228 320 C 320 206 420 108 600 0 Z"
            fill="url(#hero-arc)"
          />
          <path
            d="M600 132 C 496 186 424 250 344 320 L600 320 Z"
            fill="url(#hero-arc)"
            opacity="0.65"
          />
        </svg>
      </div>

      <div className="relative pt-5 pb-8">
        <p className="font-medium text-[13px] text-muted">Flyme Archive</p>
        <h1 className="mt-2 max-w-[620px] font-semibold text-[34px] leading-[1.16] tracking-[-0.035em]">
          把 Flyme 云端数据备份到本地。
        </h1>
        <p className="mt-3 max-w-[520px] text-[13px] text-foreground-secondary leading-6">
          应用只读取云端数据，不会删除、移动或上传你的文件。
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Chip color="success" size="sm" variant="soft">
            照片与视频
          </Chip>
          <Chip size="sm" variant="soft">
            联系人 · 待完成
          </Chip>
          <Chip size="sm" variant="soft">
            短信 · 待完成
          </Chip>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Button isDisabled={busy} onPress={onStart} size="lg">
            <Cloud className="size-[18px]" />
            开始备份
          </Button>
          <Button onPress={() => setGuide(true)} size="lg" variant="secondary">
            <Help className="size-[18px]" />
            查看使用指南
          </Button>
        </div>
      </div>

      <GuideDialog onOpenChange={setGuide} open={guide} />
    </section>
  );
}
