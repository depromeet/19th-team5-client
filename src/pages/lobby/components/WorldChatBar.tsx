import {
  IconChevronDownLine,
  IconChevronUpLine,
  IconHorizline2VerticalChatbubbleRectangularCenterLine,
  IconPaperplaneFill,
  IconXmarkLine,
} from '@karrotmarket/react-monochrome-icon';
import { useQuery } from '@tanstack/react-query';
import {
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import { FloatingError } from '@/components/common/ReadError';
import { Tag } from '@/components/common/Tag';
import { Toast } from '@/components/common/Toast';
import { useNow } from '@/hooks/common/useNow';
import type {
  LobbyConnection,
  LobbyConnectionState,
} from '@/hooks/lobby/lobbyConnection';
import { useWorldChat } from '@/hooks/lobby/useWorldChat';
import { noticeBannerQuery, noticesQuery } from '@/queries/noticeQueries';
import { failedReads, queryClient } from '@/queries/queryClient';
import { useAuthStore } from '@/stores/authStore';
import { visuallyHidden } from '@/styles/a11y.css';
import { avatarProfileImage } from '@/utils/avatarImage';
import { toSingleLineChat } from '@/utils/worldChatText';
import * as s from './WorldChatBar.css';

const previewMessages = [
  {
    id: '1',
    name: '조용한 고래',
    time: '20:31',
    text: '오늘 8시 디자인 방 같이 들어가실 분!',
    avatar: '/images/signup/boyProfile.png',
  },
  {
    id: '2',
    name: '단단한 곰',
    time: '20:32',
    text: '면접관 처음인데 질문 몇 개 준비하면 될까요?',
    avatar: '/images/kimDaeriProfile.png',
  },
  {
    id: '3',
    name: '느긋한 여우',
    time: '방금',
    text: '2부 질문 3개면 충분해요 :)',
    avatar: '/images/signup/boyProfile.png',
  },
];

const previewNotices = [
  {
    id: 'maintenance-1121',
    title: '11월 21일 새벽 서비스 점검 안내',
    body: '오전 2시부터 4시까지 서비스 이용이 잠시 중단돼요. 점검이 끝나면 정상적으로 이용할 수 있어요.',
    meta: '운영팀 · 11월 20일',
  },
];

// 회원 정보를 확인하는 동안에는 아직 연결을 시작하지 않아 closed다.
const statusCopies: Partial<Record<LobbyConnectionState, string>> = {
  closed: '월드 채팅에 연결하고 있어요.',
  connecting: '월드 채팅에 연결하고 있어요.',
  reconnecting: '월드 채팅에 다시 연결하고 있어요.',
  forbidden: '월드 채팅을 이용할 수 없어요.',
  replaced: '다른 탭에서 로비에 접속했어요.',
};
const placeholder = '메시지 보내기 · 매너 있게 이야기해요';
const emptyNotice = '등록된 공지가 없어요.';
const toastDuration = 3000;

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
});

/** 1분이 안 된 메시지는 '방금', 그 밖에는 보낸 시각(20:31) */
function formatSentAt(sentAt: string, now: number) {
  const time = Date.parse(sentAt);
  return now - time < 60_000 ? '방금' : timeFormat.format(time);
}

/**
 * 로비 왼쪽 아래의 월드 채팅과 공지.
 * - 회원: connection으로 실시간 채팅을 주고받는다. 회원 정보를 확인하는 동안에도 connection을 넘긴다.
 * - 비회원: connection 없이 공지 배너만 보고, 펼치려고 하면 로그인으로 보낸다.
 * - 튜토리얼: tutorialPreview로 고정된 예시 화면만 보여준다.
 */
export function WorldChatBar({
  className,
  tutorialPreview,
  connection = null,
  onLogin,
}: {
  className?: string;
  tutorialPreview?: 'closed' | 'panel';
  connection?: LobbyConnection | null;
  onLogin?: () => void;
}) {
  const [mode, setMode] = useState<'closed' | 'panel' | 'full'>(
    tutorialPreview ?? 'closed',
  );
  const [tab, setTab] = useState<'chat' | 'notice'>('chat');
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const preview = !!tutorialPreview;
  const isFull = mode === 'full';
  const email = useAuthStore((state) => state.email);
  const chat = useWorldChat(connection, mode === 'closed', (text, rejected) => {
    setToast((current) => ({ id: (current?.id ?? 0) + 1, text }));
    if (rejected) setDraft((value) => value || rejected);
  });
  const now = useNow(!preview && mode !== 'closed');
  const banner = useQuery(
    { ...noticeBannerQuery, enabled: !preview },
    queryClient,
  );
  const notices = useQuery(
    {
      ...noticesQuery(email),
      enabled: !!connection && isFull && tab === 'notice',
    },
    queryClient,
  );
  const feed = useRef<HTMLDivElement>(null);
  // 맨 아래를 보고 있을 때만 새 메시지를 따라 내려간다.
  const stick = useRef(true);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toastDuration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useLayoutEffect(() => {
    if (tab === 'chat' && stick.current && feed.current)
      feed.current.scrollTop = feed.current.scrollHeight;
  });

  const joined = chat.state === 'joined';
  const presence = preview
    ? '128명 접속'
    : chat.presence === null
      ? ''
      : `${chat.presence}명 접속`;
  const bannerFailures = failedReads(banner);
  const noticeFailures = failedReads(notices);
  const notice = preview
    ? '11.21 (토) 02–04시 서버 점검이 있어요'
    : bannerFailures.length
      ? '공지를 불러오지 못했어요.'
      : (banner.data?.title ?? emptyNotice);
  const unread = preview ? '12' : chat.unread > 99 ? '99+' : chat.unread || '';
  const status = statusCopies[chat.state] ?? '월드 채팅에 연결할 수 없어요.';

  function open() {
    if (!preview && !connection) {
      onLogin?.();
      return;
    }
    stick.current = true;
    chat.clearUnread();
    setMode('panel');
  }

  function submit() {
    if (!chat.send(draft)) return;
    setDraft('');
    stick.current = true;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // 한글을 조합하는 중의 Enter는 글자를 확정할 뿐이라 보내지 않는다.
    if (
      event.key !== 'Enter' ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    )
      return;
    event.preventDefault();
    submit();
  }

  const noticeList = preview ? (
    <ul className={s.notices}>
      {previewNotices.map((item) => (
        <li key={item.id} className={s.noticeCard}>
          <Tag className={s.noticeTag}>공지</Tag>
          <strong className={s.noticeTitle}>{item.title}</strong>
          <p className={s.noticeBody}>{item.body}</p>
          <small className={s.noticeMeta}>{item.meta}</small>
        </li>
      ))}
    </ul>
  ) : noticeFailures.length ? (
    <FloatingError queries={noticeFailures} title='공지를 불러오지 못했어요.' />
  ) : !notices.data ? (
    <p className={s.empty}>공지를 불러오고 있어요.</p>
  ) : notices.data.length === 0 ? (
    <p className={s.empty}>{emptyNotice}</p>
  ) : (
    <ul className={s.notices}>
      {notices.data.map((item) => (
        <li key={item.id} className={s.noticeCard}>
          <Tag className={s.noticeTag}>공지</Tag>
          <strong className={s.noticeTitle}>{item.title}</strong>
          <p className={s.noticeBody}>{item.content}</p>
          <small className={s.noticeMeta}>
            운영팀 · {dateFormat.format(Date.parse(item.createdAt))}
          </small>
        </li>
      ))}
    </ul>
  );

  const messageList = preview ? (
    <ul className={s.messages}>
      {previewMessages.map((message) => (
        <li key={message.id} className={s.message}>
          <img src={message.avatar} className={s.avatar} alt='' />
          <div>
            <small>
              {message.name}　{message.time}
            </small>
            <p>{message.text}</p>
          </div>
        </li>
      ))}
    </ul>
  ) : !joined && chat.messages.length === 0 ? (
    <p className={s.empty}>{status}</p>
  ) : chat.messages.length === 0 ? (
    <p className={s.empty}>아직 메시지가 없어요.</p>
  ) : (
    <ul className={s.messages}>
      {chat.messages.map((message) => (
        <li key={message.messageId} className={s.message}>
          <img
            src={avatarProfileImage(message.senderAvatarId)}
            className={s.avatar}
            alt=''
          />
          <div>
            <small>
              {message.senderNickname}
              <time dateTime={message.sentAt}>
                {formatSentAt(message.sentAt, now)}
              </time>
            </small>
            <p>{message.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );

  const content = (
    <>
      <div className={s.header}>
        {(['chat', 'notice'] as const).map((value) => (
          <button
            key={value}
            type='button'
            className={s.tabButton}
            aria-pressed={tab === value}
            onClick={() => {
              stick.current = true;
              setTab(value);
            }}
          >
            {value === 'chat' ? '월드 채팅' : '공지'}
          </button>
        ))}
        <span className={s.presence}>{presence}</span>
        <IconButton
          aria-label={isFull ? '축소' : '전체 보기'}
          className={s.iconButton}
          onClick={() => setMode(isFull ? 'panel' : 'full')}
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 16 16'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.6'
            aria-hidden='true'
          >
            <path d='M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4' />
          </svg>
        </IconButton>
        <IconButton
          className={s.iconButton}
          aria-label={isFull ? '월드 채팅 닫기' : '월드 채팅 접기'}
          onClick={() => setMode('closed')}
        >
          {isFull ? (
            <IconXmarkLine size={16} />
          ) : (
            <IconChevronDownLine size={16} />
          )}
        </IconButton>
      </div>
      <div
        ref={feed}
        className={s.feed}
        onScroll={({ currentTarget: el }) => {
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 32;
        }}
      >
        {isFull && tab === 'notice' ? (
          noticeList
        ) : (
          <div className={s.pinned}>
            <Tag className={s.noticeTag}>공지</Tag>
            {bannerFailures.length ? (
              <FloatingError
                queries={bannerFailures}
                title='공지를 불러오지 못했어요.'
              />
            ) : (
              notice
            )}
          </div>
        )}
        {tab === 'chat' && messageList}
      </div>
      {(tab === 'chat' || isFull) && (
        <div className={s.composer} data-locked={tab === 'notice'}>
          {toast && (
            <Toast key={toast.id} role='alert' className={s.toast}>
              {toast.text}
            </Toast>
          )}
          <input
            aria-label='메시지 보내기'
            placeholder={
              tab === 'notice'
                ? '공지에는 메시지를 보낼 수 없어요'
                : preview || joined
                  ? placeholder
                  : status
            }
            value={draft}
            onChange={(event) => setDraft(toSingleLineChat(event.target.value))}
            onKeyDown={handleKeyDown}
            disabled={preview || !joined || tab === 'notice'}
          />
          <button
            type='button'
            aria-label='메시지 보내기'
            onClick={submit}
            disabled={preview || !joined || tab === 'notice' || !draft.trim()}
          >
            <IconPaperplaneFill size={16} />
          </button>
        </div>
      )}
    </>
  );
  return (
    <section className={className} aria-label='월드 채팅'>
      {mode === 'panel' ? (
        <div className={s.panel}>{content}</div>
      ) : (
        <button
          type='button'
          className={s.bar}
          onClick={open}
          aria-label={
            !preview && !connection
              ? '로그인하고 월드 채팅 보기'
              : '월드 채팅과 공지 펼치기'
          }
          aria-expanded={false}
        >
          <Tag className={s.noticeTag}>공지</Tag>
          <span className={s.notice}>{notice}</span>
          <span className={s.chatChip}>
            <IconHorizline2VerticalChatbubbleRectangularCenterLine size={14} />
            {unread}
          </span>
          <IconChevronUpLine size={16} aria-hidden='true' />
        </button>
      )}
      <Dialog
        isOpen={isFull}
        className={s.full}
        closedby='closerequest'
        onCancel={() => setMode('panel')}
      >
        <Dialog.Header className={visuallyHidden}>
          월드 채팅과 공지
        </Dialog.Header>
        {isFull && <div className={s.fullInner}>{content}</div>}
      </Dialog>
    </section>
  );
}
