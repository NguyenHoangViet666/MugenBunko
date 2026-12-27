import { useState } from "react";
import type { ElectionDetail } from "../../../shared/elections";
import type { Mutate } from "./format";

export function Complaints({
  detail,
  admin,
  disabled,
  mutate,
}: {
  detail: ElectionDetail;
  admin: boolean;
  disabled: boolean;
  mutate: Mutate;
}) {
  const [message, setMessage] = useState(""),
    [resolution, setResolution] = useState<Record<number, string>>({});
  return (
    <section className="election-panel">
      <h2>{admin ? "Khiếu nại cần đối soát" : "Khiếu nại của tôi"}</h2>
      <p>
        Nội dung khiếu nại chỉ hiển thị với người gửi và admin. Cần giải quyết
        các khiếu nại đang mở trước khi bổ nhiệm và công bố.
      </p>
      {detail.complaints.map((c) => (
        <article className="election-complaint" key={c.id}>
          <strong>
            #{c.id}: {c.status === "open" ? "chờ xử lý" : "đã xử lý"}
          </strong>
          <p className="election-preserve">{c.message}</p>
          {c.resolution && <p>Kết quả: {c.resolution}</p>}
          {admin && c.status === "open" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void mutate(
                  `/${detail.id}/complaints/${c.id}/resolve`,
                  "POST",
                  { resolution: resolution[c.id] || "" },
                );
              }}
            >
              <label>
                Kết quả xử lý khiếu nại #{c.id}
                <textarea
                  required
                  minLength={20}
                  maxLength={3000}
                  value={resolution[c.id] || ""}
                  onChange={(e) =>
                    setResolution({ ...resolution, [c.id]: e.target.value })
                  }
                />
              </label>
              <button className="outline-btn" disabled={disabled}>
                Lưu kết quả xử lý
              </button>
            </form>
          )}
        </article>
      ))}
      {["nominations", "voting", "review"].includes(detail.status) && (
        <details>
          <summary>Gửi khiếu nại về kỳ bầu chọn</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void mutate(`/${detail.id}/complaints`, "POST", { message }).then(
                (ok) => {
                  if (ok) setMessage("");
                },
              );
            }}
          >
            <label>
              Nội dung khiếu nại
              <textarea
                required
                minLength={20}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <button
              className="outline-btn"
              disabled={
                disabled ||
                detail.complaints.some((c) => c.status === "open" && !admin)
              }
            >
              Gửi khiếu nại
            </button>
          </form>
        </details>
      )}
    </section>
  );
}
