import {
  IconChevronDownLine,
  IconChevronUpLine,
  IconCornerDownLeftLine,
  IconFlagFill,
  IconHorizline2VerticalChatbubbleRectangularCenterLine,
  IconPaperplaneFill,
} from '@karrotmarket/react-monochrome-icon';
import { useState } from 'react';
import { Dialog } from '@/components/common/Dialog';
import { IconButton } from '@/components/common/IconButton';
import { Tag } from '@/components/common/Tag';
import { visuallyHidden } from '@/styles/a11y.css';
import * as s from './WorldChatBar.css';

const previewMessages = [
  {
    name: '조용한 고래',
    time: '20:31',
    text: '오늘 8시 디자인 방 같이 들어가실 분!',
    avatar: '/images/signup/boyProfile.png',
  },
  {
    name: '단단한 곰',
    time: '20:32',
    text: '면접관 처음인데 질문 몇 개 준비하면 될까요?',
    avatar: '/images/kimDaeriProfile.png',
  },
  {
    name: '느긋한 여우',
    time: '방금',
    text: '2부 질문 3개면 충분해요 :)',
    avatar: '/images/signup/boyProfile.png',
  },
];

export function WorldChatBar({ className }: { className?: string }) {
  const [mode, setMode] = useState<'closed' | 'panel' | 'full'>('closed');
  const [tab, setTab] = useState<'chat' | 'notice'>('chat');
  const preview = import.meta.env.DEV;
  const notice = preview
    ? '11.21 (토) 02–04시 서버 점검이 있어요'
    : '등록된 공지가 없어요.';
  const content = (
    <>
      <div className={s.header}>
        {(['chat', 'notice'] as const).map((value) => (
          <button
            key={value}
            type='button'
            className={s.tabButton}
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {value === 'chat' ? '월드 채팅' : '공지'}
          </button>
        ))}
        <span className={s.presence}>
          {preview ? '미리보기 · 128명 접속' : '연결 준비 중'}
        </span>
        <IconButton
          aria-label={mode === 'full' ? '축소' : '전체 보기'}
          className={s.iconButton}
          onClick={() => setMode(mode === 'full' ? 'panel' : 'full')}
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
          aria-label='월드 채팅 접기'
          onClick={() => setMode('closed')}
        >
          <IconChevronDownLine size={16} />
        </IconButton>
      </div>
      <div className={s.feed}>
        <div className={s.pinned}>
          <Tag className={s.noticeTag}>공지</Tag>
          {notice}
        </div>
        {tab === 'chat' &&
          (preview ? (
            <ul className={s.messages}>
              {previewMessages.map((message) => (
                <li key={message.name} className={s.message}>
                  <img src={message.avatar} className={s.avatar} alt='' />
                  <div>
                    <small>
                      {message.name}　{message.time}
                    </small>
                    <p>{message.text}</p>
                  </div>
                  <span aria-hidden='true' className={s.messageTools}>
                    <IconCornerDownLeftLine size={14} />
                    <IconFlagFill size={14} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.empty}>월드 채팅을 준비하고 있어요.</p>
          ))}
      </div>
      {tab === 'chat' && (
        <div className={s.composer}>
          <input
            aria-label='메시지 보내기'
            placeholder='메시지 보내기 · 매너 있게 이야기해요'
            disabled
          />
          <button type='button' aria-label='메시지 보내기' disabled>
            <IconPaperplaneFill size={16} />
          </button>
        </div>
      )}
    </>
  );
  return (
    <section className={className} aria-label='월드 채팅' data-tour='chat'>
      {mode === 'panel' ? (
        <div className={s.panel}>{content}</div>
      ) : (
        <button
          type='button'
          className={s.bar}
          onClick={() => setMode('panel')}
          aria-label='월드 채팅과 공지 펼치기'
          aria-expanded={false}
        >
          <Tag className={s.noticeTag}>공지</Tag>
          <span className={s.notice}>{notice}</span>
          <span className={s.chatChip}>
            <IconHorizline2VerticalChatbubbleRectangularCenterLine size={14} />
            {preview ? '12' : '–'}
          </span>
          <IconChevronUpLine size={16} aria-hidden='true' />
        </button>
      )}
      <Dialog
        isOpen={mode === 'full'}
        className={s.full}
        closedby='closerequest'
        onCancel={() => setMode('panel')}
      >
        <Dialog.Header className={visuallyHidden}>
          월드 채팅과 공지
        </Dialog.Header>
        {mode === 'full' && content}
      </Dialog>
    </section>
  );
}
