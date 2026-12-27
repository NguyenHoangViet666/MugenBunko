import { useState } from "react";
import type { ElectionDetail } from "../../../shared/elections";
import { useFeedback } from "../../state/feedback";
import type { Mutate } from "./format";

export function AdminTransitions({
  detail,
  disabled,
  now,
  mutate,
  onEdit,
}: {
  detail: ElectionDetail;
  disabled: boolean;
  now: number;
  mutate: Mutate;
  onEdit: () => void;
}) {
  const { confirm } = useFeedback();
  const [reason, setReason] = useState("");
  const buttons: Record<
    string,
    { action: string; label: string; blocked?: boolean }[]
  > = {
    draft: [{ action: "open", label: "Mở ứng cử" }],
    nominations: [
      {
        action: "vote",
        label: "Mở hai vòng bỏ phiếu",
        blocked: now < Number(detail.nominationClosesAt),
      },
    ],
    voting: [
      {
        action: "close",
        label: "Chốt và đối soát kết quả",
        blocked: now < Number(detail.votingClosesAt),
      },
    ],
    review: [{ action: "publish", label: "Công bố kết quả" }],
  };
  const move = async (question: string, body: { action: string; reason?: string }) => {
    if (await confirm(question)) await mutate(`/${detail.id}/transition`, "POST", body);
  };
  return (
    <div className="election-admin-controls">
      <div className="election-actions">
        {detail.status === "draft" && (
          <button className="outline-btn" disabled={disabled} onClick={onEdit}>
            Sửa thể lệ
          </button>
        )}
        {buttons[detail.status]?.map((b) => (
          <button
            key={b.action}
            className="primary-btn"
            disabled={disabled || b.blocked}
            onClick={() => void move(
              `${b.label}? Thao tác này thay đổi giai đoạn của kỳ bầu chọn.`,
              { action: b.action },
            )}
          >
            {b.label}
          </button>
        ))}
      </div>
      {!["completed", "cancelled"].includes(detail.status) && (
        <details>
          <summary>Hủy kỳ bầu chọn</summary>
          <label>
            Lý do hủy
            <textarea
              minLength={10}
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button
            className="outline-btn"
            disabled={disabled || reason.trim().length < 10}
            onClick={() => void move(
              "Hủy kỳ bầu chọn? Lý do sẽ được công khai.",
              { action: "cancel", reason },
            )}
          >
            Xác nhận hủy kỳ
          </button>
        </details>
      )}
    </div>
  );
}
