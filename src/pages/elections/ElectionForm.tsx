import { useState } from "react";
import type { ElectionRules, ElectionSummary } from "../../../shared/elections";
import { ruleLabels } from "../../../shared/elections";
import { localDate } from "./format";

export function ElectionForm({
  rules,
  initial,
  busy,
  onSave,
  onClose,
}: {
  rules: ElectionRules;
  initial?: ElectionSummary;
  busy: boolean;
  onSave: (body: unknown) => Promise<unknown>;
  onClose: () => void;
}) {
  const [policy, setPolicy] = useState({ ...rules }),
    [title, setTitle] = useState(initial?.title || ""),
    [description, setDescription] = useState(
      initial?.description ||
        "Cộng đồng bầu chọn và hội đồng mod thẩm định độc lập. Admin quyết định bổ nhiệm cuối cùng, kèm lý do công khai.",
    );
  const [nomination, setNomination] = useState(
      localDate(initial?.nominationClosesAt || Date.now() + 7 * 86400000),
    ),
    [voting, setVoting] = useState(
      localDate(initial?.votingClosesAt || Date.now() + 14 * 86400000),
    );
  return (
    <form
      className="election-panel election-form"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          title,
          description,
          rules: policy,
          nominationClosesAt: new Date(nomination).getTime(),
          votingClosesAt: new Date(voting).getTime(),
        });
      }}
    >
      <h2>{initial ? "Sửa thể lệ bản nháp" : "Kỳ bầu chọn mới"}</h2>
      <p>
        Thể lệ và lịch sẽ khóa khi mở ứng cử. Thời gian nhập theo múi giờ thiết
        bị ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
      </p>
      <label>
        Tên kỳ
        <input
          required
          minLength={5}
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Thể lệ công khai
        <textarea
          required
          minLength={20}
          maxLength={10000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <div className="election-fields">
        <label>
          Hạn ứng cử
          <input
            type="datetime-local"
            required
            value={nomination}
            onChange={(e) => setNomination(e.target.value)}
          />
        </label>
        <label>
          Hạn bỏ phiếu
          <input
            type="datetime-local"
            required
            value={voting}
            onChange={(e) => setVoting(e.target.value)}
          />
        </label>
        {Object.entries(ruleLabels).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min={
                [
                  "voterAgeDays",
                  "candidateAgeDays",
                  "minCommunityVotes",
                ].includes(key)
                  ? 0
                  : 1
              }
              max={key === "reviewApprovalPercent" ? 100 : undefined}
              required
              value={policy[key as keyof typeof ruleLabels]}
              onChange={(e) =>
                setPolicy({ ...policy, [key]: Number(e.target.value) })
              }
            />
          </label>
        ))}
      </div>
      <label className="election-check">
        <input
          type="checkbox"
          checked={policy.requireVerifiedEmail}
          onChange={(e) =>
            setPolicy({ ...policy, requireVerifiedEmail: e.target.checked })
          }
        />{" "}
        Yêu cầu email đã xác thực
      </label>
      <label>
        Tình huống xét tuyển
        <textarea
          required
          minLength={20}
          maxLength={2000}
          value={policy.scenario}
          onChange={(e) => setPolicy({ ...policy, scenario: e.target.value })}
        />
      </label>
      <div className="election-actions">
        <button className="primary-btn" disabled={busy}>
          Lưu bản nháp
        </button>
        <button
          type="button"
          className="outline-btn"
          disabled={busy}
          onClick={onClose}
        >
          Hủy chỉnh sửa
        </button>
      </div>
    </form>
  );
}
