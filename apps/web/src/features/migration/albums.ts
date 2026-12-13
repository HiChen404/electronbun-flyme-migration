import type { Album } from "./api";

/** 父相册加 `父 / 子` 命名的子相册，视为同一组。 */
export function groupIds(albums: Album[], album: Album) {
  return albums
    .filter(
      (item) => item.id === album.id || item.name.startsWith(`${album.name} / `)
    )
    .map((item) => item.id);
}

export function toggleGroup(albums: Album[], ids: number[], album: Album) {
  const group = groupIds(albums, album);
  if (ids.includes(album.id)) {
    return ids.filter((id) => !group.includes(id));
  }
  return [...new Set([...ids, ...group])];
}

export function selection(albums: Album[], ids: number[]) {
  const picked = albums.filter((album) => ids.includes(album.id));
  const videos = picked.reduce((total, album) => total + album.videos, 0);
  const items = picked.reduce((total, album) => total + album.count, 0);
  return {
    albums: picked,
    bytes: picked.reduce((total, album) => total + album.bytes, 0),
    items,
    photos: Math.max(0, items - videos),
    videos,
  };
}

export function libraryTotals(albums: Album[], timeline: number) {
  const videos = albums.reduce((total, album) => total + album.videos, 0);
  return {
    albums: albums.length,
    bytes: albums.reduce((total, album) => total + album.bytes, 0),
    photos: Math.max(0, timeline - videos),
    videos,
  };
}
