import { useState } from "react";
import { Link } from "react-router";
import type { ElectionCandidate, ElectionDetail } from "../../../shared/elections";
import { candidateStatus, decisionStatus } from "../../../shared/elections";
import { paths } from "../../app/paths";
import { useFeedback } from "../../state/feedback";
import type { User } from "../../types";
import { date } from "./format";
import type { Mutate } from "./format";
import { ReviewForm } from "./ReviewForm";

export function CandidateCard({
  candidate: c,
  detail,
  currentUser,
  disabled,
  now,
  mutate,
}: {
  candidate: ElectionCandidate;
  detail: ElectionDetail;
  currentUser: User | null;
  disabled: boolean;
  now: number;
  mutate: Mutate;
}) {
  const own = currentUser?.id === c.userId,
    admin = !!currentUser?.roles.includes("admin");
  const [reason, setReason] = useState(""),
    [note, setNote] = useState(""),
    [override, setOverride] = useState(""),
    [supplement, setSupplement] = useState("");
  const { confirm } = useFeedback();
  const endpoint = `/${detail.id}/candidates/${c.id}`;
  const decide = async (action: string) => {
    const question = action === "appoint" ? `Bổ nhiệm @${c.username} và cấp quyền mod ngay?` : "Lưu quyết định hồ sơ này?";
    if (await confirm(question))
      await mutate(endpoint + "/decision", "POST", {
        action,
        reason,
        internalNote: note,
        overrideReason: override,
      });
  };
  const withdraw = async () => {
    if (await confirm("Rút hồ sơ? Phiếu cho bạn sẽ không tính khi chốt."))
      await mutate(endpoint, "PUT", { action: "withdraw" });
  };
  const revoke = async () => {
    if (await confirm("Kết thúc nhiệm kỳ và thu hồi quyền mod?"))
      await mutate(endpoint + "/tenure", "POST", { action: "revoke", reason });
  };
  return (
    <article
      className="election-panel election-candidate"
      id={"election-candidate-" + c.id}
    >
      <div className="election-title-row">
        <div>
          <h3>{c.displayname}</h3>
          <Link to={paths.user(c.username)}>@{c.username}</Link>
        </div>
        <span className="election-badge">{candidateStatus[c.status]}</span>
      </div>
      {c.motivation && (
        <>
          <h4>Lý do ứng cử</h4>
          <p className="election-preserve">{c.motivation}</p>
          <p>
            <strong>Thời gian:</strong> {c.availability}
          </p>
          <details>
            <summary>Kinh nghiệm và xử lý tình huống</summary>
            <p className="election-preserve">{c.experience}</p>
            <p>
              <strong>Tình huống:</strong> {detail.rules.scenario}
            </p>
            <p className="election-preserve">{c.scenarioAnswer}</p>
          </details>
        </>
      )}
      {c.verificationReason && <p>Nhận xét kiểm tra: {c.verificationReason}</p>}
      {c.decision !== "pending" && (
        <div className="election-decision">
          <strong>{decisionStatus[c.decision]}</strong>
          <p>{c.publicReason}</p>
          {c.decision === "appointed" && (
            <p>
              Thử việc đến {date(c.probationEndsAt)}, nhiệm kỳ đến{" "}
              {date(c.termEndsAt)}
              {c.confirmedAt ? ". Đã hoàn thành thử việc" : ""}
              {c.endedAt ? ". Đã kết thúc: " + c.endReason : ""}
            </p>
          )}
        </div>
      )}
      {own &&
        ["nominations", "voting"].includes(detail.status) &&
        !["withdrawn", "ineligible"].includes(c.status) && (
          <button
            className="outline-btn"
            disabled={disabled}
            onClick={() => void withdraw()}
          >
            Rút hồ sơ của tôi
          </button>
        )}
      {own && c.decision === "needs_info" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void mutate(endpoint, "PUT", {
              action: "supplement",
              supplement,
            }).then((ok) => {
              if (ok) setSupplement("");
            });
          }}
        >
          <label>
            Giải trình bổ sung
            <textarea
              required
              minLength={20}
              maxLength={4000}
              value={supplement}
              onChange={(e) => setSupplement(e.target.value)}
            />
          </label>
          <button className="primary-btn" disabled={disabled}>
            Gửi bổ sung hồ sơ
          </button>
        </form>
      )}
      {c.supplement && (
        <details>
          <summary>Giải trình bổ sung</summary>
          <p className="election-preserve">{c.supplement}</p>
        </details>
      )}
      {detail.canReview &&
        detail.status === "voting" &&
        c.status === "eligible" &&
        !own && (
          <ReviewForm
            key={
              c.id +
              "-" +
              (detail.myReviews.find((r) => r.candidateId === c.id)?.comment ||
                "")
            }
            review={detail.myReviews.find((r) => r.candidateId === c.id)}
            disabled={disabled || now >= Number(detail.votingClosesAt)}
            onSave={(body) => mutate(endpoint + "/review", "PUT", body)}
          />
        )}
      {admin &&
        detail.status === "nominations" &&
        ["submitted", "eligible", "ineligible"].includes(c.status) && (
          <div className="election-admin-controls">
            <label>
              Nhận xét kiểm tra @{c.username}
              <textarea
                maxLength={2000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <div className="election-actions">
              <button
                className="primary-btn"
                disabled={disabled || reason.trim().length < 10}
                onClick={() =>
                  void mutate(endpoint + "/verify", "POST", {
                    eligible: true,
                    reason,
                  })
                }
              >
                Xác nhận đủ điều kiện
              </button>
              <button
                className="outline-btn"
                disabled={disabled || reason.trim().length < 10}
                onClick={() =>
                  void mutate(endpoint + "/verify", "POST", {
                    eligible: false,
                    reason,
                  })
                }
              >
                Chưa đủ điều kiện
              </button>
            </div>
          </div>
        )}
      {admin &&
        detail.status === "review" &&
        ["eligible", "ineligible"].includes(c.status) &&
        ["pending", "needs_info"].includes(c.decision) && (
          <div className="election-admin-controls">
            <h4>Quyết định của admin</h4>
            <label>
              Lý do công khai cho @{c.username}
              <textarea
                maxLength={3000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <label>
              Ghi chú nội bộ cho @{c.username}
              <textarea
                maxLength={3000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <label>
              Giải trình nếu bổ nhiệm khác đề xuất cho @{c.username}
              <textarea
                maxLength={3000}
                value={override}
                onChange={(e) => setOverride(e.target.value)}
              />
            </label>
            <p>
              Giải trình tối thiểu 30 ký tự nếu chưa đạt ngưỡng hoặc xếp sau số
              ghế tuyển. Quyền mod được cấp ngay khi xác nhận bổ nhiệm.
            </p>
            <div className="election-actions">
              <button
                className="primary-btn"
                disabled={
                  disabled ||
                  reason.trim().length < 20 ||
                  c.status !== "eligible"
                }
                onClick={() => void decide("appoint")}
              >
                Bổ nhiệm @{c.username}
              </button>
              <button
                className="outline-btn"
                disabled={disabled || reason.trim().length < 20}
                onClick={() => void decide("request_info")}
              >
                Yêu cầu bổ sung
              </button>
              <button
                className="outline-btn"
                disabled={disabled || reason.trim().length < 20}
                onClick={() => void decide("reject")}
              >
                Không bổ nhiệm
              </button>
            </div>
          </div>
        )}
      {admin && c.internalNote && <p>Ghi chú nội bộ: {c.internalNote}</p>}
      {admin && c.overrideReason && (
        <p>Giải trình khác đề xuất: {c.overrideReason}</p>
      )}
      {admin &&
        detail.status === "completed" &&
        c.decision === "appointed" &&
        !c.endedAt && (
          <div className="election-admin-controls">
            <label>
              Lý do đánh giá nhiệm kỳ @{c.username}
              <textarea
                maxLength={3000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <div className="election-actions">
              <button
                className="outline-btn"
                disabled={
                  disabled ||
                  reason.trim().length < 20 ||
                  !!c.confirmedAt ||
                  now < Number(c.probationEndsAt) ||
                  now >= Number(c.termEndsAt)
                }
                onClick={() =>
                  void mutate(endpoint + "/tenure", "POST", {
                    action: "confirm",
                    reason,
                  })
                }
              >
                Xác nhận hết thử việc
              </button>
              <button
                className="outline-btn"
                disabled={
                  disabled ||
                  reason.trim().length < 20 ||
                  now >= Number(c.termEndsAt)
                }
                onClick={() => void revoke()}
              >
                Kết thúc nhiệm kỳ
              </button>
            </div>
          </div>
        )}
    </article>
  );
}
