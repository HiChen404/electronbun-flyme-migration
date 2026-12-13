import {
  Alert,
  Button,
  Card,
  Checkbox,
  Chip,
  SearchField,
} from "@heroui/react";
import { useState } from "react";
import { Folder as FolderOpen, Play, RotateCcw } from "@/components/icons";
import { selection, toggleGroup } from "../albums";
import { count, type State, size } from "../api";

import type { Run } from "./types";

export function Choose({
  state,
  run,
  ids,
  onSelect,
  onReview,
}: {
  state: State;
  run: Run;
  ids: number[];
  onSelect: (next: number[]) => void;
  onReview?: () => void;
}) {
  const albums = state.library?.albums ?? [];
  const [query, setQuery] = useState("");
  const picked = selection(albums, ids);
  const visible = albums.filter((album) =>
    album.name.toLowerCase().includes(query.trim().toLowerCase())
  );
  const allSelected = albums.length > 0 && ids.length === albums.length;
  const someSelected = ids.length > 0 && !allSelected;

  if (!albums.length) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <span className="flex size-11 items-center justify-center rounded-xl bg-surface-secondary text-muted">
          <FolderOpen className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold text-lg">没有找到相册</h2>
          <p className="mt-1 text-[13px] text-muted">
            这个账号里还没有可备份的照片或视频。
          </p>
        </div>
        <Button onPress={() => run("logout")} variant="secondary">
          返回登录
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-semibold text-xl tracking-[-0.02em]">
          选择要保存的相册
        </h2>
        <p className="mt-1.5 text-[13px] text-foreground-secondary leading-6">
          云端共 {count(state.library?.timeline ?? 0)} 项，其中{" "}
          {count(state.library?.unique ?? 0)}{" "}
          个不同文件。换账号请先在设置里退出登录。
        </p>
      </div>

      {state.library?.consistent === false ? (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>云端总数和文件清单不一致</Alert.Title>
            <Alert.Description>
              现在不能全量下载，请重新连接核对，或只选择部分相册。
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Checkbox
          isIndeterminate={someSelected}
          isSelected={allSelected}
          onChange={(checked) =>
            onSelect(checked ? albums.map((album) => album.id) : [])
          }
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            全部相册（{albums.length}）
          </Checkbox.Content>
        </Checkbox>

        <SearchField
          aria-label="搜索相册"
          className="w-full sm:w-64"
          onChange={setQuery}
          value={query}
          variant="secondary"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="搜索相册" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>

      <Card className="gap-0 overflow-hidden p-0">
        {visible.map((album, index) => (
          <div
            className={index > 0 ? "border-separator border-t" : undefined}
            key={album.id}
          >
            <Checkbox
              className="w-full px-3.5 py-2.5"
              isSelected={ids.includes(album.id)}
              onChange={() => onSelect(toggleGroup(albums, ids, album))}
              variant="secondary"
            >
              <Checkbox.Content className="w-full items-center">
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="truncate font-medium text-[13px]">
                    {album.name}
                  </span>
                  <span className="ml-auto shrink-0 text-right text-[11px] text-muted tabular-nums">
                    {count(album.count - album.videos)} 张照片 ·{" "}
                    {count(album.videos)} 个视频 · {size(album.bytes)}
                  </span>
                </span>
              </Checkbox.Content>
            </Checkbox>
          </div>
        ))}
        {visible.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted">
            没有匹配的相册。
          </p>
        ) : null}
      </Card>

      <div className="rounded-xl border border-border px-3.5 py-3">
        <p className="text-[11px] text-muted">保存位置</p>
        <code className="mt-1 block break-all font-mono text-[11px] text-foreground-secondary">
          {state.root || "还没有选择保存位置"}
        </code>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {state.root ? (
            <Chip size="sm" variant="soft">
              可用空间 {size(state.free)}
            </Chip>
          ) : null}
          <Chip size="sm" variant="soft">
            保留相册层级与原文件名
          </Chip>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip size="sm" variant="soft">
            {ids.length} 个相册
          </Chip>
          <Chip size="sm" variant="soft">
            {count(picked.items)} 项
          </Chip>
          <Chip color="accent" size="sm" variant="soft">
            {size(picked.bytes)}
          </Chip>
        </div>
        <p className="text-[11px] text-muted leading-5">
          其中 {count(picked.photos)} 张照片、{count(picked.videos)}{" "}
          个视频。同名但内容不同的文件先跳过，全部下载结束后再集中处理，不会覆盖本地文件。
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          className="sm:min-w-[200px]"
          isDisabled={!(state.root && ids.length)}
          onPress={() => run("start", { ids })}
          size="lg"
        >
          <Play className="size-4" />
          开始下载 {count(picked.items)} 项
        </Button>
        <Button onPress={() => run("choose")} variant="secondary">
          <FolderOpen className="size-4" />
          {state.root ? "更改保存位置" : "选择保存位置"}
        </Button>
        {state.root ? (
          <Button onPress={() => run("open")} variant="ghost">
            打开文件夹
          </Button>
        ) : null}
        {onReview ? (
          <Button onPress={onReview} variant="ghost">
            <RotateCcw className="size-4" />
            上次结果
          </Button>
        ) : null}
      </div>
    </div>
  );
}
