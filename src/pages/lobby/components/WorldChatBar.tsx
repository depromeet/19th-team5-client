import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Tag } from '@/components/common/Tag';
import * as s from './WorldChatBar.css';

export function WorldChatBar({ className }: { className?: string }) {
  const [mode, setMode] = useState<'closed' | 'panel' | 'full'>('closed');
  const [tab, setTab] = useState<'chat' | 'notice'>('chat');
  const content = (
    <>
      <div className={s.tabs}>
        <button
          type='button'
          className={s.tabButton}
          aria-pressed={tab === 'chat'}
          onClick={() => setTab('chat')}
        >
          월드 채팅
        </button>
        <button
          type='button'
          className={s.tabButton}
          aria-pressed={tab === 'notice'}
          onClick={() => setTab('notice')}
        >
          공지
        </button>
      </div>
      <p>
        {tab === 'notice'
          ? '등록된 공지가 없어요.'
          : '월드 채팅을 준비하고 있어요.'}
      </p>
    </>
  );
  return (
    <section className={className} aria-label='월드 채팅' data-tour='chat'>
      {mode === 'panel' ? (
        <div className={s.panel}>
          {content}
          <div className={s.tabs}>
            <Button variant='secondary' onClick={() => setMode('full')}>
              전체 보기
            </Button>
            <Button variant='secondary' onClick={() => setMode('closed')}>
              접기
            </Button>
          </div>
        </div>
      ) : (
        <button
          type='button'
          className={s.bar}
          onClick={() => setMode('panel')}
          aria-label='월드 채팅과 공지 펼치기'
        >
          <Tag className={s.noticeTag}>공지</Tag>
          <span className={s.notice}>등록된 공지가 없어요.</span>
          <span className={s.chatChip}>월드 채팅</span>
          <span aria-hidden='true'>⌃</span>
        </button>
      )}
      <Dialog
        isOpen={mode === 'full'}
        className={s.full}
        closedby='closerequest'
        onCancel={() => setMode('panel')}
      >
        <Dialog.Header>월드 채팅과 공지</Dialog.Header>
        <Dialog.Body>{content}</Dialog.Body>
        <Dialog.Footer>
          <Button variant='secondary' onClick={() => setMode('panel')}>
            축소
          </Button>
        </Dialog.Footer>
      </Dialog>
    </section>
  );
}
