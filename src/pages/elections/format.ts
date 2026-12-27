import type { ElectionReview } from "../../../shared/elections";

export type Mutate = (path: string, method: "POST" | "PUT", body: unknown) => Promise<boolean>;

export const date = (value: number | null) => (value ? new Date(Number(value)).toLocaleString("vi-VN") : "—");

/** Giá trị cho ô datetime-local, tính theo múi giờ của thiết bị. */
export const localDate = (value: number) => {
  const offset = new Date(value).getTimezoneOffset() * 60000;
  return new Date(value - offset).toISOString().slice(0, 16);
};

export const verdictLabel: Record<ElectionReview["verdict"], string> = {
  pass: "Đạt",
  fail: "Chưa đạt",
  abstain: "Không tham gia đánh giá",
};
