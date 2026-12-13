/**
 * 写剪贴板。
 *
 * 打包后的页面使用 `views://` 自定义协议，在 WebKit 里不算安全上下文，
 * `navigator.clipboard` 可能不存在，所以保底用隐藏 textarea + execCommand。
 */
export async function copyText(value: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // 权限被拒绝或不是安全上下文时继续走保底方案。
  }

  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  return copied;
}
