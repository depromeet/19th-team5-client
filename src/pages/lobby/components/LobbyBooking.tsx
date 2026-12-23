import { IconChevronLeftLine } from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import type { RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { useCurrentMember } from '@/hooks/reservation/useMemberReservations';
import { TicketImage } from '@/pages/reservation/components/BookingTicket';
import * as ticket from '@/pages/reservation/components/BookingTicket.css';
import { MemberRoomList } from '@/pages/reservation/components/MemberRooms';
import { RoomRequestQuota } from '@/pages/reservation/components/RoomRequestQuota';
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
    description: '좋은 답변을 듣는 눈을 길러요.',
    hint: '질문 카드를 고르고 피드백 남기기',
    detail: '질문을 고르고 면접자의 답변에 피드백을 남겨요.',
    portrait: '/images/kimDaeriProfile.png',
  },
};

export function LobbyBooking({ close }: { close: () => void }) {
  const [role, setRole] = useState<RoomRole>('INTERVIEWEE');
  const member = useCurrentMember();
  const [prompt, setPrompt] = useState<'tickets' | 'interviewer' | null>(null);
  function confirmRole() {
    if (role === 'INTERVIEWER') setPrompt('interviewer');
    else if (member?.ticketBalance === 0) setPrompt('tickets');
    else setConfirmed(true);
  }
  const [confirmed, setConfirmed] = useState(false);
  const [request, setRequest] = useState<{ date: string; hour: string } | null>(
    null,
  );
  function back() {
    if (request) setRequest(null);
    else if (confirmed) setConfirmed(false);
    else close();
  }
  return (
    <Dialog isOpen className={s.dialog} closedby='closerequest' onCancel={back}>
      <Dialog.Header className={s.heading}>
        <button
          type='button'
          aria-label='뒤로'
          className={s.back}
          onClick={back}
        >
          <IconChevronLeftLine size={22} />
        </button>
        {request
          ? '시간대와 방 제목을 입력해주세요.'
          : confirmed
            ? '원하는 시간대에 방을 예약해요'
            : '어느 역할로 참여해볼까요?'}
      </Dialog.Header>
      <Dialog.Body>
        {confirmed ? (
          <>
            <div hidden={!!request}>
              <MemberRoomList
                selectedRole={role}
                onRequest={(date, hour) => setRequest({ date, hour })}
              />
            </div>
            {request && (
              <RoomRequestQuota
                onDone={back}
                initialDate={request.date}
                initialHour={request.hour}
              />
            )}
          </>
        ) : (
          <div className={roles.layout}>
            <fieldset className={roles.choices} aria-label='역할 선택'>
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
                        <strong className={roles.name}>{option.name}</strong>
                        <span className={s.description}>
                          {option.description}
                        </span>
                      </span>
                      <span className={roles.hint}>{option.hint}</span>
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
              <Button variant='dark' onClick={confirmRole}>
                역할 선택 완료
              </Button>
              <Button variant='outline' onClick={close}>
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
