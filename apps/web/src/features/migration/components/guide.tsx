import { Button, Modal, Separator } from "@heroui/react";

const steps = [
  [
    "连接账号",
    "点击「开始备份」后会在应用内打开 Flyme 官网，完成登录即可。勾选「在这台电脑上保持登录」，下次打开会自动恢复。",
  ],
  ["选择相册", "默认全选。可以只挑选需要的相册，父相册会连同子相册一起备份。"],
  [
    "选择保存位置",
    "照片按云端的相册层级保存，文件名保持原样。保存位置和可用空间会提前显示。",
  ],
  [
    "下载与校验",
    "每个文件都要通过大小、云端 MD5 和本地 SHA-256 校验才会落盘。中途可以暂停或停止，已经保存的文件会保留。",
  ],
  [
    "处理结果",
    "下载结束后再核对一遍云端清单。同名但内容不同的文件不会被覆盖，可以选择保留两份。",
  ],
] as const;

export function GuideDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  return (
    <Modal isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[560px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>使用指南</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="space-y-4">
              {steps.map(([title, text], index) => (
                <div className="flex gap-3" key={title}>
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-[11px] text-accent tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-sm">{title}</p>
                    <p className="mt-1 text-[13px] text-foreground-secondary leading-6">
                      {text}
                    </p>
                  </div>
                </div>
              ))}
              <Separator />
              <p className="text-muted text-xs leading-5">
                应用只读取云端数据。登录信息、备份记录和临时文件都保存在本机，照片不会上传到任何第三方服务器。
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button onPress={() => onOpenChange(false)}>知道了</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
