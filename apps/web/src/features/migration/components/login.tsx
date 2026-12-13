import {
  Alert,
  Button,
  Chip,
  Disclosure,
  Input,
  Kbd,
  Switch,
} from "@heroui/react";
import { useState } from "react";

import { Code } from "@/components/code";
import { Cloud, Key } from "@/components/icons";

import type { Run } from "./types";

const steps = [
  {
    content: (
      <>
        在已登录的 Flyme 云相册页面按 <Kbd>⌥⌘I</Kbd> 打开开发者工具。
      </>
    ),
    id: "devtools",
  },
  {
    content: (
      <>
        进入「网络 / Network」，选择「全部 / All」，刷新页面，然后搜索{" "}
        <Code>get.do</Code>。
      </>
    ),
    id: "network",
  },
  {
    content: (
      <>
        点开 <Code>api-photos.flyme.cn</Code> 的请求，在「请求标头 / Request
        Headers」中找到 <Code>Cookie</Code>。
      </>
    ),
    id: "header",
  },
  {
    content: (
      <>
        复制 <Code>Cookie</Code> 后面的整段内容，只粘贴到本机应用。
      </>
    ),
    id: "copy",
  },
];

export function Login({ run, remembered }: { run: Run; remembered: boolean }) {
  const [remember, setRemember] = useState(true);
  const [cookie, setCookie] = useState("");

  return (
    <div className="space-y-5">
      <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <Cloud className="size-[22px]" />
      </span>

      <div>
        <h1 className="font-semibold text-2xl tracking-[-0.02em]">
          连接 Flyme，开始备份
        </h1>
        <p className="mt-2 text-[13px] text-foreground-secondary leading-6">
          文件只保存在你选择的目录，云端内容不会被修改。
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
      </div>

      {remembered ? (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>登录信息需要重新确认</Alert.Title>
            <Alert.Description>
              已保存的登录信息这次没有恢复成功。可以重试，或清除后重新登录。
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <div className="space-y-3">
        <Button
          className="w-full"
          onPress={() => run("login", { remember })}
          size="lg"
        >
          <Key className="size-4" />
          打开 Flyme 官网登录
        </Button>

        <Switch isSelected={remember} onChange={setRemember}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            在这台电脑上保持登录
          </Switch.Content>
        </Switch>
      </div>

      <div className="space-y-2">
        <p className="text-[12px] text-foreground-secondary leading-5">
          会打开一个独立的 Flyme 登录窗口，登录成功后自动关闭并读取云端清单。
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip size="sm" variant="soft">
            最多等待 5 分钟
          </Chip>
          <Chip size="sm" variant="soft">
            {remember ? "登录信息保存在本机" : "本次不保存登录信息"}
          </Chip>
        </div>
        <p className="text-[11px] text-muted leading-5">
          {remember
            ? "可在设置中随时清除，不会写入日志或导出报告。"
            : "关闭应用后需要重新登录。"}
        </p>
      </div>

      {remembered ? (
        <div className="flex flex-wrap gap-2">
          <Button onPress={() => run("restore")} size="sm" variant="secondary">
            重试恢复登录
          </Button>
          <Button onPress={() => run("logout")} size="sm" variant="tertiary">
            清除登录信息
          </Button>
        </div>
      ) : null}

      <Disclosure>
        <Disclosure.Heading>
          <Button
            className="w-full justify-between text-muted"
            slot="trigger"
            variant="ghost"
          >
            <span className="flex items-center gap-2 text-[13px]">
              <Key className="size-4" />
              使用 Cookie 连接（进阶）
            </span>
            <Disclosure.Indicator />
          </Button>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="mt-1 space-y-4 rounded-xl border border-border bg-surface-secondary/60 p-4">
            <ol className="space-y-3">
              {steps.map((step, index) => (
                <li className="flex gap-2.5" key={step.id}>
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-[10px] text-accent tabular-nums">
                    {index + 1}
                  </span>
                  <p className="text-[13px] text-foreground-secondary leading-6">
                    {step.content}
                  </p>
                </li>
              ))}
            </ol>
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>不要分享这段信息</Alert.Title>
                <Alert.Description>
                  Cookie 能访问你的云相册，请勿发给任何人，也不要提交到 Issue
                  中。
                </Alert.Description>
              </Alert.Content>
            </Alert>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                const value = cookie.trim();
                if (!value) {
                  return;
                }
                setCookie("");
                run("login", { cookie: value, remember });
              }}
            >
              <Input
                aria-label="Cookie"
                autoComplete="off"
                className="flex-1"
                maxLength={16_384}
                name="cookie"
                onChange={(event) => setCookie(event.target.value)}
                placeholder="a=…; b=…"
                type="password"
                value={cookie}
              />
              <Button isDisabled={!cookie.trim()} type="submit">
                连接并读取
              </Button>
            </form>
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </div>
  );
}
