import type { ElectionDetail } from '../../../../shared/elections';

/** Một biểu mẫu của kỳ bầu chọn: các ô chữ, và nơi gửi. */
export interface Editor {
  kind: 'election' | 'application' | 'review' | 'verify' | 'decision' | 'tenure' | 'supplement' | 'invite' | 'cancel' | 'resolve' | 'complaint';
  title: string;
  path: string;
  method: 'post' | 'put';
  fields: Record<string, string>;
  extra?: Record<string, unknown>;
}

/** Những gì các phần của màn hình bầu chọn dùng chung. */
export interface Desk {
  detail: ElectionDetail;
  userId?: number;
  admin: boolean;
  disabled: boolean;
  edit: (editor: Editor) => void;
  send: (path: string, body: unknown, method?: 'post' | 'put') => Promise<boolean>;
}

export const dateTime = (value: number | null) => value ? new Date(Number(value)).toLocaleString('vi-VN') : 'chưa đặt';
export const passed = (value: number | null) => Date.now() >= Number(value);
