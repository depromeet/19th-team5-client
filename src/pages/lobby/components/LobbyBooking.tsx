import { IconChevronLeftLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorDialog } from '@/components/common/ErrorDialog';
import { interviewPaths } from '@/constants/common/paths';
import { useCurrentMemberQuery } from '@/hooks/reservation/useMemberReservations';
import { TicketImage } from '@/pages/reservation/components/BookingTicket';
import * as ticket from '@/pages/reservation/components/BookingTicket.css';
import { MemberRoomList } from '@/pages/reservation/components/MemberRooms';
import * as roles from '@/pages/reservation/RoleSelectionPage.css';
import * as s from './LobbyBooking.css';

const choices = {
  INTERVIEWEE: {
    name: '면접자',
    description: '내 답변을 실전처럼 연습해요.',
    hint: '질문에 답하고 키워드 피드백 받기',
    detail: '주어진 질문에 답하고 면접 결과를 받아요.',
    portrait: '/images/signup/boyProfile.png',
  },
  INTERVIEWER: {
    name: '면접관',
    description: '답변을 평가하고 사고하는 능력을 길러요.',
    hint: '질문 카드를 고르고 피드백 남기기',
    detail: '질문을 고르고 면접자의 답변에 피드백을 남겨요.',
    portrait: '/images/kimDaeriProfile.png',
  },
};

export function LobbyBooking() {
  const navigate = useNavigate();
  const close = () => navigate(interviewPaths.lobbyHome, { replace: true });
  const [role, setRole] = useState<RoomRole>('INTERVIEWEE');
  const balance = useCurrentMemberQuery();
  const member = balance.data;
  const [balanceError, setBalanceError] = useState(false);
  const [prompt, setPrompt] = useState<'tickets' | 'interviewer' | null>(null);
  function confirmRole() {
    if (role === 'INTERVIEWER') setPrompt('interviewer');
    else if (balance.isError) setBalanceError(true);
    else if (member?.ticketBalance === 0) setPrompt('tickets');
    else setConfirmed(true);
  }
  const [confirmed, setConfirmed] = useState(false);
  function back() {
    if (confirmed) setConfirmed(false);
    else close();
  }
  if (balanceError)
    return (
      <ErrorDialog
        title='면접권 정보를 불러오지 못했어요'
        pending={balance.isFetching}
        onClose={() => setBalanceError(false)}
        onRetry={async () => {
          const result = await balance.refetch();
          if (!result.isSuccess) return;
          setBalanceError(false);
          if (result.data.ticketBalance === 0) setPrompt('tickets');
          else setConfirmed(true);
        }}
      />
    );
  return (
    <Dialog isOpen className={s.dialog} closedby='closerequest' onCancel={back}>
      <Dialog.Header className={s.heading}>
        <button
          type='button'
          aria-label='뒤로'
          className={s.back}
          onClick={back}
        >
          <IconChevronLeftLine size={32} />
        </button>
        {confirmed
          ? '원하는 시간대에 방을 예약해요'
          : '어느 역할로 참여해볼까요?'}
      </Dialog.Header>
      <Dialog.Body>
        {confirmed ? (
          <MemberRoomList selectedRole={role} onClose={back} />
        ) : (
          <div className={s.layout}>
            <fieldset className={s.choices} aria-label='역할 선택'>
              {(['INTERVIEWEE', 'INTERVIEWER'] as const).map((value) => {
                const option = choices[value];
                return (
                  <button
                    type='button'
                    key={value}
                    className={s.roleCard}
                    aria-label={option.name}
                    aria-pressed={role === value}
                    onClick={() => setRole(value)}
                  >
                    <span className={roles.copy}>
                      <span>
                        <strong className={s.name}>{option.name}</strong>
                        <span className={s.description}>
                          {option.description}
                        </span>
                      </span>
                      <span className={s.hint}>{option.hint}</span>
                    </span>
                    <img src={option.portrait} className={s.portrait} alt='' />
                  </button>
                );
              })}
            </fieldset>
            <aside className={s.summary}>
              <h3>
                {role === 'INTERVIEWEE' ? '면접자로' : '면접관으로'} 참여할게요
              </h3>
              <p>{choices[role].detail}</p>
              <Button
                size='large'
                variant='dark'
                disabled={role === 'INTERVIEWEE' && balance.isPending}
                onClick={confirmRole}
              >
                역할 선택 완료
              </Button>
              <Button size='large' variant='outline' onClick={close}>
                닫기
              </Button>
            </aside>
          </div>
        )}
      </Dialog.Body>
      {prompt && (
        <Dialog
          isOpen
          className={ticket.dialog}
          onCancel={() => setPrompt(null)}
          closedby='closerequest'
        >
          {prompt === 'tickets' && <TicketImage shortage />}
          <Dialog.Header>
            {prompt === 'tickets'
              ? '면접권이 다 떨어졌어요'
              : '이번엔 내가 면접관이에요'}
          </Dialog.Header>
          {prompt === 'tickets' ? (
            <Dialog.Description>
              면접관으로 참여해 담당 평가를 모두 제출하면 면접권 1장을 받아요.
            </Dialog.Description>
          ) : (
            <Dialog.Body className={s.promptContent}>
              <div className={s.preview}>
                <span>
                  <img
                    alt=''
                    src={
                      member?.avatarId === 2
                        ? '/images/signup/girlProfile.png'
                        : choices.INTERVIEWEE.portrait
                    }
                  />
                  내 모습
                </span>
                <b aria-hidden>→</b>
                <span>
                  <img alt='' src={choices.INTERVIEWER.portrait} />
                  면접자에게 보여질 모습
                </span>
              </div>
              <dl className={ticket.facts}>
                <dt>면접권</dt>
                <dd data-balance>담당 평가를 모두 제출하면 1장 지급</dd>
                <dt>취소</dt>
                <dd>면접 1시간 전까지</dd>
              </dl>
            </Dialog.Body>
          )}
          <Dialog.Footer className={ticket.actions}>
            <Button
              size='large'
              variant='secondary'
              onClick={() => setPrompt(null)}
            >
              {prompt === 'tickets' ? '닫기' : '뒤로'}
            </Button>
            <Button
              size='large'
              variant='dark'
              onClick={() => {
                if (prompt === 'tickets') {
                  setRole('INTERVIEWER');
                  setPrompt('interviewer');
                } else {
                  setPrompt(null);
                  setConfirmed(true);
                }
              }}
            >
              {prompt === 'tickets' ? '면접관으로 참여하기' : '확인'}
            </Button>
          </Dialog.Footer>
        </Dialog>
      )}
    </Dialog>
  );
}
