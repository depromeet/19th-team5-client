import { useState } from 'react';
import type { Room, RoomRole } from '@/apis/roomApi';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { RoomBooking } from '@/pages/reservation/components/MemberBookings';
import {
  MemberRoomList,
  RoomSummary,
} from '@/pages/reservation/components/MemberRooms';
import { RoomRequestQuota } from '@/pages/reservation/components/RoomRequestQuota';
import * as s from '../LobbyPage.css';

export function LobbyBooking({ close }: { close: () => void }) {
  const [role, setRole] = useState<RoomRole | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [request, setRequest] = useState(false);
  function back() {
    if (request) setRequest(false);
    else if (room) setRoom(null);
    else if (role) setRole(null);
    else close();
  }
  return (
    <Dialog
      isOpen
      className={s.bookingDialog}
      closedby='closerequest'
      onCancel={close}
    >
      <Dialog.Header>
        {request
          ? '면접방 개설 요청'
          : room
            ? '예약 상세'
            : role
              ? '원하는 시간대에 방을 예약해요'
              : '어느 역할로 참여해볼까요?'}
      </Dialog.Header>
      <Dialog.Body>
        {role && (
          <div hidden={!!room || request}>
            <MemberRoomList selectedRole={role} onChoose={setRoom} />
            <Button variant='secondary' onClick={() => setRequest(true)}>
              개설 요청하기
            </Button>
          </div>
        )}
        {request && <RoomRequestQuota onDone={back} />}
        {room && role && (
          <>
            <RoomSummary room={room} />
            <RoomBooking room={room} selectedRole={role} />
          </>
        )}
        {!role && (
          <div className={s.roleGrid}>
            {(['INTERVIEWEE', 'INTERVIEWER'] as const).map((r) => (
              <button
                type='button'
                key={r}
                className={s.roleCard}
                onClick={() => setRole(r)}
              >
                <img
                  width='64'
                  alt=''
                  src={
                    r === 'INTERVIEWER'
                      ? '/images/kimDaeriProfile.png'
                      : '/images/signup/boyProfile.png'
                  }
                />
                {r === 'INTERVIEWER' ? '면접관으로 참여' : '면접자로 참여'}
              </button>
            ))}
          </div>
        )}
      </Dialog.Body>
      <Dialog.Footer>
        {role && (
          <Button variant='secondary' onClick={back}>
            뒤로
          </Button>
        )}
        <Button variant='text' onClick={close}>
          닫기
        </Button>
      </Dialog.Footer>
    </Dialog>
  );
}
