// Runs only inside the official album page. Use the site's own authenticated
// client for temporary URLs. No signing material crosses the WebView boundary.
async function _queryAlbum(command) {
  if (location.origin !== "https://photos.flyme.cn") {
    throw new Error("login");
  }
  if (!window.__archiveAlbumClient) {
    const id = Date.now();
    window.webpackJsonp(
      [],
      {
        [id]: (_module, _exports, require) => {
          window.__archiveAlbumClient = Object.values(require.c).find(
            (entry) =>
              entry.exports?.generatePostOptions && entry.exports?.signUrl
          )?.exports;
        },
      },
      [id]
    );
  }
  const client = window.__archiveAlbumClient;
  if (!client) {
    throw new Error("client");
  }
  if (command.key) {
    return `https:${client.signUrl(command.key)}`;
  }
  const endpoints = { dir: "albums", file: "albumPhotos", group: "photoGroup" };
  const route = client.APIS[endpoints[command.kind]];
  const parameters =
    command.kind === "group"
      ? { order: 1 }
      : {
          isWebp: true,
          limit: command.kind === "dir" ? 100 : 34,
          offset: command.offset,
          order: 1,
          ...(command.kind === "file" ? { dirId: command.id } : {}),
        };
  const response = await fetch(route, client.generatePostOptions(parameters));
  const body = await response.json();
  if (!response.ok || body.code !== 200 || !body.value) {
    throw new Error("session");
  }
  const { count, end, years, dir, file } = body.value;
  if (command.kind === "group") {
    return { count, years: years.map((y) => y.count) };
  }
  const rows =
    command.kind === "dir"
      ? dir.map(({ id, dirName, parentId, userId, fileNum }) => ({
          dirName,
          fileNum,
          id,
          parentId,
          userId,
        }))
      : file.map(
          ({
            id,
            fileName,
            dirId,
            userId,
            size,
            url,
            md5,
            shootTime,
            isVideo,
          }) => ({
            dirId,
            fileName,
            id,
            isVideo,
            md5,
            shootTime,
            size,
            url,
            userId,
          })
        );
  return { count, end, rows };
}
