import { Button, Checkbox } from "@heroui/react";
import { Images, RefreshCw } from "@/components/icons";
import { selection, toggleGroup } from "../../albums";
import { type Album, count, size } from "../../api";

import { Panel } from "../panel";

const visible = 6;

export function AlbumPanel({
  albums,
  busy,
  ids,
  onRefresh,
  onSelect,
  onStart,
}: {
  albums: Album[];
  busy: boolean;
  ids: number[];
  onRefresh: () => void;
  onSelect: (next: number[]) => void;
  onStart: () => void;
}) {
  const picked = selection(albums, ids);
  const allSelected = albums.length > 0 && ids.length === albums.length;

  return (
    <Panel
      action={
        <Button
          className="h-7 gap-1.5 px-2 text-muted text-xs"
          isDisabled={busy}
          onPress={onRefresh}
          size="sm"
          variant="ghost"
        >
          <RefreshCw className="size-3.5" />
          刷新
        </Button>
      }
      title={`云端相册 (${albums.length})`}
    >
      {albums.length ? (
        <ul className="-mx-1 space-y-0.5">
          {albums.slice(0, visible).map((album) => (
            <li key={album.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-1.5 transition-colors duration-150 hover:bg-surface-secondary">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-accent">
                  <Images className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-[13px]">
                    {album.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted tabular-nums">
                    {count(album.count)} 个 · {size(album.bytes)}
                  </span>
                </span>
                <Checkbox
                  aria-label={`选择相册 ${album.name}`}
                  isSelected={ids.includes(album.id)}
                  onChange={() => onSelect(toggleGroup(albums, ids, album))}
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                  </Checkbox.Content>
                </Checkbox>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-muted text-xs">这个账号里还没有相册。</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-separator border-t pt-3">
        <p className="text-[11px] text-muted tabular-nums">
          已选 {ids.length} 个相册 · {count(picked.items)} 项
        </p>
        <div className="flex items-center gap-1">
          <Button
            className="h-7 px-2 text-xs"
            onPress={() => onSelect(allSelected ? [] : albums.map((a) => a.id))}
            size="sm"
            variant="ghost"
          >
            {allSelected ? "取消全选" : "全选"}
          </Button>
          <Button
            isDisabled={busy || !ids.length}
            onPress={onStart}
            size="sm"
            variant="secondary"
          >
            备份所选
          </Button>
        </div>
      </div>
    </Panel>
  );
}
