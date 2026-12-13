import { toast } from "@heroui/react";

import { Check } from "@/components/icons";

/**
 * 统一的短反馈。只用于「用户刚做了什么」的确认，
 * 需要解释原因和下一步的错误仍然走常驻 Alert。
 */
export const notify = {
  success(title: string, description?: string) {
    toast.success(title, {
      description,
      indicator: <Check className="size-4 text-success" />,
    });
  },
  warning(title: string, description?: string) {
    toast.warning(title, { description });
  },
};
