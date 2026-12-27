import { useState } from "react";
import type { ElectionDetail } from "../../../shared/elections";
import type { Mutate } from "./format";

export function Ballot({
  detail,
  uid,
  disabled,
  mutate,
}: {
  detail: ElectionDetail;
  uid: number;
  disabled: boolean;
  mutate: Mutate;
}) {
  const [ids, setIds] = useState(detail.myBallot);
  return (
    <section className="election-panel">
      <h2>Phiếu tín nhiệm cộng đồng</h2>
      {detail.canVote ? (
        <>
          <p>
            Chọn tối đa {detail.rules.maxChoices} ứng viên. Có thể lưu lại để
            thay đổi hoặc bỏ tất cả lựa chọn trước hạn. Kết quả tổng hợp được
            công bố sau khi admin hoàn tất xét tuyển.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void mutate(`/${detail.id}/ballot`, "PUT", { candidateIds: ids });
            }}
          >
            <fieldset disabled={disabled}>
              <legend>Ứng viên bạn tín nhiệm</legend>
              {detail.candidates
                .filter((c) => c.status === "eligible")
                .map((c) => (
                  <label className="election-check" key={c.id}>
                    <input
                      type="checkbox"
                      checked={ids.includes(c.id)}
                      disabled={
                        c.userId === uid ||
                        (!ids.includes(c.id) &&
                          ids.length >= detail.rules.maxChoices)
                      }
                      onChange={(e) =>
                        setIds(
                          e.target.checked
                            ? [...ids, c.id]
                            : ids.filter((i) => i !== c.id),
                        )
                      }
                    />
                    {c.displayname} (@{c.username})
                    {c.userId === uid ? ", không tự bầu cho mình" : ""}
                  </label>
                ))}
            </fieldset>
            <p>
              {ids.length}/{detail.rules.maxChoices} lựa chọn. Đã lưu:{" "}
              {detail.myBallot.length} lựa chọn
            </p>
            <button className="primary-btn" disabled={disabled}>
              Lưu phiếu tín nhiệm
            </button>
          </form>
        </>
      ) : (
        <p>
          Bạn chưa thuộc danh sách cử tri đủ điều kiện đã chốt khi mở phiếu.
          Kiểm tra yêu cầu tuổi tài khoản và email trong thể lệ.
        </p>
      )}
    </section>
  );
}
