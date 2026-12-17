"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MEMO_LENGTH, REPORT_TONES, TONE_LABELS, type ReportTone } from "@/lib/report-constants";
import { Icon } from "./icon";
import { ReportResult } from "./report-result";

const EXAMPLES = [
  {
    label: "초등 수학",
    memo: `초4 수학 · 큰 수 읽고 쓰기
중간에 0이 들어간 수를 읽을 때 가끔 실수
네 자리씩 끊어 읽으니 혼자서도 잘함
숙제는 교재 24~27쪽
다음 시간엔 큰 수의 크기 비교`,
  },
  {
    label: "중등 영어",
    memo: `중1 영어 · 일반동사 과거형
불규칙 동사 관련 질문 많았음
예문 보면서 과거형 연습
숙제 단어장 8과 복습
다음 시간 과거형 의문문`,
  },
];

type Draft = { original: string; text: string };

async function requestReport(memo: string, tone: ReportTone): Promise<string> {
  const response = await fetch("/api/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ memo: memo.trim(), tone }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.report !== "string" || !data.report.trim()) {
    throw new ReportRequestError(
      typeof data?.error?.message === "string"
        ? data.error.message
        : "전달문을 생성하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }
  return data.report;
}

class ReportRequestError extends Error {}

export function ReportForm() {
  const [memo, setMemo] = useState("");
  const [previousMemo, setPreviousMemo] = useState("");
  const [tone, setTone] = useState<ReportTone>("default");
  const [drafts, setDrafts] = useState<Map<string, Draft>>(() => new Map());
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const memoRef = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(review);
  const key = JSON.stringify([memo, tone]);
  const draft = drafts.get(key);
  const canSubmit = !busy && memo.trim().length > 0 && memo.length <= MAX_MEMO_LENGTH;

  useEffect(() => {
    if (review === previousStep.current) return;
    previousStep.current = review;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [review]);

  function changeMemo(value: string, backup = "") {
    // Keep edits across tone changes, but start fresh for a new student after clearing.
    if (!memo && !backup && value !== previousMemo && drafts.size > 0) setDrafts(new Map());
    setMemo(value);
    setPreviousMemo(backup);
    setError("");
  }

  async function generate() {
    if (!canSubmit) return;
    setError("");
    setBusy(true);
    try {
      const text = await requestReport(memo, tone);
      setDrafts((current) => new Map(current).set(key, { original: text, text }));
      setReview(true);
    } catch (reason) {
      setError(reason instanceof ReportRequestError
        ? reason.message
        : "서버에 연결할 수 없어요. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="steps">
        <span className={review ? "done" : "current"} aria-current={review ? undefined : "step"}>
          <b>{review ? <Icon name="check" /> : 1}</b>수업 메모
        </span>
        <Icon name="next" />
        <span className={review ? "current" : ""} aria-current={review ? "step" : undefined}>
          <b>2</b>전달문 확인
        </span>
      </div>
      <div className="sr-only" role="status">{busy && "전달문을 다듬고 있어요"}</div>
      {review && draft ? (
        <section className="review">
          <h1 ref={heading} tabIndex={-1}>전달문을 확인해 주세요</h1>
          <p>보내기 전에 수업 내용과 숙제 범위를 확인하고 바로 수정할 수 있어요.</p>
          <ReportResult
            memo={memo}
            tone={tone}
            report={draft.text}
            original={draft.original}
            onChange={(text) => setDrafts((current) => new Map(current).set(key, { ...draft, text }))}
            onBack={() => setReview(false)}
          />
        </section>
      ) : (
        <form
          className={drafts.size ? "entry returning" : "entry"}
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmit) return;
            if (draft) setReview(true);
            else void generate();
          }}
        >
          <h1 ref={heading} tabIndex={-1}>오늘 어떤 수업을 했나요?</h1>
          <p>짧게 메모하면 학부모님께 보낼 문장으로 다듬어 드려요.</p>
          <div className="surface">
            <div className="row">
              <label className="field" htmlFor="lesson-memo">수업 메모</label>
              <div className="picker">
                <select
                  aria-label="예시 불러오기"
                  disabled={busy}
                  value=""
                  onChange={(event) => {
                    const example = EXAMPLES[Number(event.target.value)].memo;
                    if (memo !== example) changeMemo(example, previousMemo || memo);
                  }}
                >
                  <option disabled value="">예시 불러오기</option>
                  {EXAMPLES.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
                </select>
                <Icon name="down" />
              </div>
            </div>
            <textarea
              ref={memoRef}
              id="lesson-memo"
              value={memo}
              disabled={busy}
              rows={5}
              spellCheck={false}
              maxLength={MAX_MEMO_LENGTH}
              aria-describedby="memo-count"
              placeholder="오늘 배운 내용과 학생의 반응, 숙제를 적어 주세요."
              onChange={(event) => changeMemo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <div className="row meta">
              <button
                type="button"
                className="ghost"
                disabled={busy || (!memo && !previousMemo)}
                onClick={() => {
                  changeMemo(previousMemo, previousMemo ? "" : memo);
                  memoRef.current?.focus();
                }}
              >
                <Icon name="reset" />{previousMemo ? "되돌리기" : "비우기"}
              </button>
              <span id="memo-count">
                <b>{memo.length.toLocaleString("ko-KR")}</b> / {MAX_MEMO_LENGTH.toLocaleString("ko-KR")}자
              </span>
            </div>
          </div>
          <fieldset disabled={busy}>
            <legend>어떤 말투로 쓸까요?</legend>
            <div className="tones" data-tone={tone}>
              {REPORT_TONES.map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={tone === value}
                  onClick={() => {
                    setTone(value);
                    setError("");
                  }}
                >
                  <Icon name="check" /><span>{TONE_LABELS[value]}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <button className="action" type="submit" disabled={!canSubmit} aria-busy={busy}>
            {busy ? (
              <span className="working">
                <span className="dots" aria-hidden="true"><i /><i /><i /></span>
                전달문을 다듬고 있어요
              </span>
            ) : (
              <>{draft ? "작성한 전달문 보기" : "전달문 만들기"} <Icon name="arrow" /></>
            )}
          </button>
          {error && <p className="hint error" role="alert">{error}</p>}
          {draft && (
            <button
              type="button"
              className="ghost back"
              disabled={busy}
              onClick={() => {
                if (draft.text === draft.original || window.confirm("다시 만들면 수정한 내용이 사라져요. 계속할까요?")) {
                  void generate();
                }
              }}
            >
              <Icon name="reset" />전달문 다시 만들기
            </button>
          )}
        </form>
      )}
    </>
  );
}
