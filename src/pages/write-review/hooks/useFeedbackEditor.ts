import { isCancel } from 'axios';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useLocation, useNavigate } from 'react-router';
import { useStore } from 'zustand';
import { getApiErrorInfo } from '@/apis/getApiErrorInfo';
import { interviewPaths } from '@/constants/common/paths';
import { createFeedbackStore } from '@/stores/feedbackStore';
import type {
  FeedbackApi,
  FeedbackDraft,
  InterviewFeedback,
} from '@/types/review';
import {
  getFeedbackCommentError,
  toSingleLineComment,
} from '@/utils/feedbackComment';
import { emptyFeedback, hasValidFeedbackKeywords } from '@/utils/feedbackDraft';
import {
  clearFeedbackDrafts,
  loadFeedbackDrafts,
  saveFeedbackDrafts,
} from '@/utils/feedbackDraftStorage';
import { getSecondsRemaining, useFeedbackClock } from './useFeedbackClock';

export type FeedbackDialog =
  | { type: 'blank' }
  | { type: 'confirm' }
  | { type: 'complete'; ticketGranted: boolean; ticketBalance?: number };

export type FeedbackCheck = {
  needsStrengths: boolean;
  needsImprovements: boolean;
  commentError?: string;
};

type FeedbackNotice = { tone: 'status' | 'error'; text: string };

export function checkFeedback(
  draft: FeedbackDraft,
  keywords: InterviewFeedback['keywords'],
): FeedbackCheck {
  return {
    needsStrengths: !hasValidFeedbackKeywords(
      draft.strengths,
      keywords.strengths,
    ),
    needsImprovements: !hasValidFeedbackKeywords(
      draft.improvements,
      keywords.improvements,
    ),
    commentError: getFeedbackCommentError(draft.comment),
  };
}

function isComplete(check: FeedbackCheck) {
  return (
    !check.needsStrengths && !check.needsImprovements && !check.commentError
  );
}

/**
 * 평가 작성 화면의 상태와 동작. 면접자 전원의 평가표를 한 화면에서 쓰고,
 * 브라우저에 자동 저장하며, 전원을 다 채우면 한 번에 차례로 제출한다.
 */
export function useFeedbackEditor(sheet: InterviewFeedback, api: FeedbackApi) {
  const { interviewees, keywords, deadline, draftKey } = sheet;
  const [store] = useState(() => {
    const saved = loadFeedbackDrafts(draftKey);
    return createFeedbackStore(
      Object.fromEntries(
        interviewees.map(({ id }) => [id, saved[id] ?? emptyFeedback()]),
      ),
      getSecondsRemaining(deadline),
    );
  });
  const storedDrafts = useStore(store, (state) => state.drafts);
  // 다시 들어온 뒤 재조회로 면접자가 늘면 그 사람의 초안은 아래 효과에서 채운다. 그 전에는 빈 평가표로 그린다.
  const drafts = useMemo(
    () =>
      Object.fromEntries(
        interviewees.map(({ id }) => [id, storedDrafts[id] ?? emptyFeedback()]),
      ),
    [interviewees, storedDrafts],
  );
  const attempted = useStore(store, (state) => state.attempted);
  const expired = useStore(store, (state) => state.seconds === 0);
  // 이 편집기에서 서버가 받아 준 면접자. 서버 현황이 늦게 갱신돼도 제출 완료로 둔다.
  const [acceptedIds, setAcceptedIds] = useState<ReadonlySet<string>>(
    new Set(),
  );
  // 다른 탭에서 낸 평가표도 반영되도록 최신 서버 현황과 합친다.
  const submittedIds = useMemo<ReadonlySet<string>>(
    () =>
      new Set([
        ...interviewees.filter((p) => p.submitted).map((p) => p.id),
        ...acceptedIds,
      ]),
    [interviewees, acceptedIds],
  );
  const needsCheck = useRef(false);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());
  const [dialog, setDialog] = useState<FeedbackDialog>();
  const [notice, setNotice] = useState<FeedbackNotice>();
  const [busy, setBusy] = useState(false);
  const [focusInvalid, setFocusInvalid] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  // 제출을 마쳤거나 마감 안내에서 로비로 갈 때는 이탈 확인 없이 나간다.
  const isLeavingRef = useRef(false);
  // 화면을 떠난 뒤 끝난 제출이 새 편집기의 초안을 내거나 지우지 않게 한다.
  const activeRef = useRef(true);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useFeedbackClock(store, deadline);

  // 새로 생긴 면접자는 이 브라우저에 남은 초안이 있으면 이어 쓰고, 없으면 빈 평가표로 시작한다.
  useEffect(() => {
    const current = store.getState().drafts;
    const missing = interviewees.filter(({ id }) => !current[id]);
    if (missing.length === 0) return;
    const saved = loadFeedbackDrafts(draftKey);
    store
      .getState()
      .addMissingDrafts(
        Object.fromEntries(
          missing.map(({ id }) => [id, saved[id] ?? emptyFeedback()]),
        ),
      );
  }, [store, interviewees, draftKey]);

  const pending = interviewees.filter(({ id }) => !submittedIds.has(id));
  const checks = Object.fromEntries(
    interviewees.map(({ id }) => [id, checkFeedback(drafts[id], keywords)]),
  );
  const completeCount = interviewees.filter(
    ({ id }) => submittedIds.has(id) || isComplete(checks[id]),
  ).length;
  const blocker = useBlocker(
    ({ currentLocation }) =>
      !isLeavingRef.current &&
      currentLocation.pathname === pathname &&
      pending.length > 0 &&
      deadline > Date.now(),
  );
  const leaveRequested = blocker.state === 'blocked';
  // 낼 평가표가 남은 채 마감되면 마감 안내가 다른 팝업보다 먼저 뜬다.
  const showExpired =
    expired && pending.length > 0 && dialog?.type !== 'complete';

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!focusInvalid) return;
    sheetRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')
      ?.focus();
    setFocusInvalid(false);
  }, [focusInvalid]);

  /** 아직 내지 않은 평가표만 저장한다. 저장하지 못해도 작성은 이어 간다. */
  function persist(next: Record<string, FeedbackDraft>, done = submittedIds) {
    try {
      saveFeedbackDrafts(
        draftKey,
        deadline,
        Object.fromEntries(
          Object.entries(next).filter(([id]) => !done.has(id)),
        ),
      );
    } catch {
      setNotice({
        tone: 'error',
        text: '작성 내용을 이 브라우저에 저장하지 못했어요.',
      });
    }
  }

  function edit(id: string, draft: FeedbackDraft) {
    const next = { ...draft, comment: toSingleLineComment(draft.comment) };
    store.getState().editDraft(id, next);
    setNotice(undefined);
    persist(store.getState().drafts);
  }

  /** 제출하기: 빈칸이 있으면 안내하고, 다 채웠으면 최종 확인을 띄운다. */
  function requestSubmit() {
    setNotice(undefined);
    store.getState().markAttempted();
    const blank = pending.some(
      ({ id }) => checks[id].needsStrengths || checks[id].needsImprovements,
    );
    if (blank) setDialog({ type: 'blank' });
    // 키워드는 다 골랐고 한 줄 평만 고칠 곳이 있으면 그 칸으로 바로 옮긴다.
    else if (pending.some(({ id }) => checks[id].commentError))
      setFocusInvalid(true);
    else setDialog({ type: 'confirm' });
  }

  function closeDialog() {
    if (dialog?.type === 'blank') setFocusInvalid(true);
    setDialog(undefined);
  }

  /**
   * 아직 내지 않은 면접자의 평가표를 차례로 낸다. 서버는 한 명씩 받으므로
   * 일부가 실패하면 성공한 사람은 제출 완료로 잠그고, 실패한 사람만 다시 낸다.
   */
  async function submitAll() {
    if (busy) return;
    setBusy(true);
    setDialog(undefined);
    setNotice(undefined);
    const done = new Set(submittedIds);
    const failed = new Set<string>();
    let ticketGranted = false;
    let closed = false;
    let accepted = false;
    let canceled = false;
    if (needsCheck.current) {
      const recorded = await api.refresh().catch(() => undefined);
      if (!activeRef.current) return;
      if (!recorded) {
        setNotice({
          tone: 'error',
          text: '제출 현황을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
        });
        setBusy(false);
        return;
      }
      for (const id of recorded) done.add(id);
      needsCheck.current = false;
    }
    for (const { id } of pending) {
      if (done.has(id)) continue;
      try {
        const result = await api.submit(
          id,
          store.getState().drafts[id] ?? emptyFeedback(),
        );
        accepted = true;
        if (!activeRef.current) break;
        ticketGranted ||= result.ticketGranted;
        done.add(id);
      } catch (error) {
        if (!activeRef.current) break;
        // 계정이 바뀌면 이전 응답은 취소된다. 다음 요청에는 새 계정의 인증이 붙으므로 멈춘다.
        if (isCancel(error)) {
          canceled = true;
          failed.add(id);
          break;
        }
        const { code } = getApiErrorInfo(error);
        if (code === 'ALREADY_EVALUATED') done.add(id);
        else if (code === 'EVALUATION_CLOSED') {
          closed = true;
          break;
        } else failed.add(id);
      }
    }
    if (!activeRef.current) {
      // 이미 받아 준 평가표는 제출 현황을 다시 받아 다음 편집기에 넘긴다.
      if (accepted) void api.refresh().catch(() => undefined);
      return;
    }
    if (failed.size > 0 && !canceled) {
      // 응답만 잃고 서버에는 저장됐을 수 있어 제출 현황으로 다시 맞춘다.
      const recorded = await api.refresh().catch(() => undefined);
      if (!activeRef.current) return;
      needsCheck.current = !recorded;
      for (const id of failed) {
        if (recorded?.has(id)) {
          done.add(id);
          failed.delete(id);
        }
      }
    }
    setAcceptedIds(done);
    setFailedIds(failed);
    persist(store.getState().drafts, done);
    setBusy(false);

    if (closed) {
      const seconds = getSecondsRemaining(deadline);
      store.getState().setSeconds(seconds);
      // 마감 전인데 닫혀 있으면 면접이 아직 끝나지 않은 경우다.
      if (seconds > 0)
        setNotice({
          tone: 'error',
          text: '지금은 피드백을 제출할 수 없어요. 면접이 끝난 뒤 다시 시도해 주세요.',
        });
      return;
    }
    if (failed.size > 0) {
      if (!canceled)
        setNotice({
          tone: 'error',
          text: `${failed.size}명의 피드백을 제출하지 못했어요. 남은 피드백을 다시 제출해 주세요.`,
        });
      return;
    }
    clearFeedbackDrafts(draftKey);
    const ticketBalance = ticketGranted
      ? await api.ticketBalance().catch(() => undefined)
      : undefined;
    setDialog({ type: 'complete', ticketGranted, ticketBalance });
  }

  function leaveToLobby() {
    isLeavingRef.current = true;
    blocker.reset?.();
    navigate(interviewPaths.lobbyHome, { replace: true });
  }

  return {
    store,
    sheetRef,
    drafts,
    checks,
    attempted,
    expired,
    busy,
    submittedIds,
    failedIds,
    pendingCount: pending.length,
    completeCount,
    notice,
    showExpired,
    dialog: showExpired ? undefined : dialog,
    leaveRequested: leaveRequested && !showExpired,
    edit,
    requestSubmit,
    closeDialog,
    submitAll: () => void submitAll(),
    /** 로비로 돌아가기: 낼 평가표가 남았으면 이탈 확인이 뜬다. */
    goToLobby: () => navigate(interviewPaths.lobbyHome),
    leaveToLobby,
    continueWriting: () => blocker.reset?.(),
    /** 이탈 확인에서 나가기: 막아 둔 이동(로비, 홈 등)을 이어 간다. */
    proceedLeaving: () => {
      isLeavingRef.current = true;
      blocker.proceed?.();
    },
  };
}
