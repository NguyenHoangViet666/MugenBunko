import { useState } from "react";
import type { ElectionCandidate, ElectionDetail } from "../../../shared/elections";
import { candidateStatus } from "../../../shared/elections";
import type { Mutate } from "./format";

export function ApplicationArea({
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
  const own = detail.candidates.find((c) => c.userId === uid),
    [show, setShow] = useState(false),
    [nominee, setNominee] = useState("");
  const canApply =
    !detail.applicationIssues.length &&
    (!own || ["invited", "submitted", "eligible"].includes(own.status));
  return (
    <section className="election-panel">
      <h2>Tham gia xây dựng đội ngũ</h2>
      {detail.applicationIssues.length > 0 && (
        <p>{detail.applicationIssues.join(". ")}.</p>
      )}
      {own && (
        <p>
          Hồ sơ của bạn: <strong>{candidateStatus[own.status]}</strong>.{" "}
          {own.status === "invited"
            ? "Bạn cần đồng ý đề cử bằng cách nộp đầy đủ hồ sơ."
            : ""}
        </p>
      )}
      {canApply && (
        <button
          className="primary-btn"
          disabled={disabled}
          onClick={() => setShow(!show)}
        >
          {own?.status === "invited"
            ? "Đồng ý đề cử & viết hồ sơ"
            : own
              ? "Chỉnh sửa hồ sơ"
              : "Tự ứng cử"}
        </button>
      )}
      {show && canApply && (
        <ApplicationForm
          key={own?.id || "new"}
          candidate={own}
          scenario={detail.rules.scenario}
          disabled={disabled}
          onSubmit={async (body) => {
            if (
              await mutate(
                `/${detail.id}/candidates${own ? "/" + own.id : ""}`,
                own ? "PUT" : "POST",
                body,
              )
            )
              setShow(false);
          }}
        />
      )}
      <details>
        <summary>Đề cử một thành viên khác</summary>
        <p>
          Thành viên được đề cử phải đồng ý trước hạn. Lời mời chưa được đồng ý
          không xuất hiện trong danh sách công khai.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void mutate(`/${detail.id}/candidates`, "POST", {
              nomineeUsername: nominee,
            }).then((ok) => {
              if (ok) setNominee("");
            });
          }}
        >
          <label>
            Tên tài khoản được đề cử
            <input
              required
              maxLength={50}
              value={nominee}
              onChange={(e) => setNominee(e.target.value)}
            />
          </label>
          <button
            className="outline-btn"
            disabled={disabled || !nominee.trim()}
          >
            Gửi đề cử
          </button>
        </form>
      </details>
    </section>
  );
}

function ApplicationForm({
  candidate,
  scenario,
  disabled,
  onSubmit,
}: {
  candidate?: ElectionCandidate;
  scenario: string;
  disabled: boolean;
  onSubmit: (body: unknown) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState({
    motivation: candidate?.motivation || "",
    experience: candidate?.experience || "",
    availability: candidate?.availability || "",
    scenarioAnswer: candidate?.scenarioAnswer || "",
  });
  return (
    <form
      className="election-form"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit(draft);
      }}
    >
      <p>
        Hồ sơ dưới đây được công khai sau khi bạn đồng ý nộp. Chỉnh sửa sẽ đưa
        hồ sơ về trạng thái chờ kiểm tra.
      </p>
      {(
        [
          ["motivation", "Lý do ứng cử", 30, 3000],
          ["experience", "Kinh nghiệm cộng đồng", 10, 2000],
          ["availability", "Thời gian có thể tham gia", 5, 280],
          ["scenarioAnswer", "Trả lời tình huống", 30, 4000],
        ] as const
      ).map(([key, label, min, max]) => (
        <label key={key}>
          {label}
          {key === "scenarioAnswer" && <small>{scenario}</small>}
          <textarea
            required
            minLength={min}
            maxLength={max}
            value={draft[key]}
            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          />
        </label>
      ))}
      <label className="election-check">
        <input required type="checkbox" /> Tôi đồng ý ứng cử và công khai hồ sơ
        trên.
      </label>
      <button className="primary-btn" disabled={disabled}>
        Nộp hồ sơ ứng cử
      </button>
    </form>
  );
}
