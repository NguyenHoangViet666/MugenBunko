import { useState } from "react";
import type { ElectionReview } from "../../../shared/elections";
import { verdictLabel } from "./format";

export function ReviewForm({
  review,
  disabled,
  onSave,
}: {
  review?: ElectionReview;
  disabled: boolean;
  onSave: (body: unknown) => Promise<unknown>;
}) {
  const [verdict, setVerdict] = useState(review?.verdict || "abstain"),
    [comment, setComment] = useState(review?.comment || ""),
    [criteria, setCriteria] = useState(
      review?.criteria || { rules: false, fairness: false, evidence: false },
    );
  return (
    <details className="election-admin-controls">
      <summary>
        {review
          ? "Sửa đánh giá hội đồng của tôi"
          : "Đánh giá với tư cách hội đồng mod"}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({ verdict, criteria, comment });
        }}
      >
        <p>
          Nhận xét của bạn dành cho admin. Khi có xung đột lợi ích, chọn không
          tham gia đánh giá và nêu lý do.
        </p>
        {(
          [
            ["rules", "Hiểu quy định"],
            ["fairness", "Giữ công bằng"],
            ["evidence", "Xử lý dựa trên bằng chứng"],
          ] as const
        ).map(([key, label]) => (
          <label className="election-check" key={key}>
            <input
              type="checkbox"
              checked={criteria[key]}
              disabled={disabled}
              onChange={(e) =>
                setCriteria({ ...criteria, [key]: e.target.checked })
              }
            />
            {label}
          </label>
        ))}
        <label>
          Kết luận của hội đồng
          <select
            value={verdict}
            onChange={(e) =>
              setVerdict(e.target.value as ElectionReview["verdict"])
            }
          >
            {Object.entries(verdictLabel).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nhận xét đánh giá
          <textarea
            required
            minLength={10}
            maxLength={3000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
        <button className="primary-btn" disabled={disabled}>
          Lưu đánh giá hội đồng
        </button>
      </form>
    </details>
  );
}
