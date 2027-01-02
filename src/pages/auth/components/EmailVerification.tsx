import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  confirmEmailCode,
  type Purpose,
  sendEmailCode,
  type Verification,
} from '@/apis/emailVerificationApi';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/common/TextField';
import { useNow } from '@/hooks/common/useNow';
import { emailPattern } from '@/utils/authPassword';
import { formatTime } from '@/utils/formatTime';
import { secondsBetween } from '@/utils/time';
import * as styles from './EmailVerification.css';

const ttl = 300;
const cooldown = 60;
const maxMistakes = 5;

export function EmailVerification({
  purpose,
  verification,
  onVerified,
  onError,
}: {
  purpose: Purpose;
  verification: Verification | null;
  onVerified: (value: Verification | null) => void;
  onError?: (message: string) => void;
}) {
  const signup = purpose === 'SIGNUP';
  const { state } = useLocation();
  const delayedId = useId();
  const [email, setEmail] = useState('');
  const [valid, setValid] = useState(false);
  const [sentAt, setSentAt] = useState<number>();
  const [code, setCode] = useState('');
  const [mistakes, setMistakes] = useState(0);
  const [emailError, setEmailError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [limited, setLimited] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const reportEmailError = onError ?? setEmailError;
  const reportCodeError = onError ?? setCodeError;
  const sent = sentAt !== undefined;
  const showCode = sent || (signup && limited);
  const now = useNow(sent && !limited);
  const elapsed = sent ? secondsBetween(sentAt, now) : 0;
  const remaining = Math.max(0, ttl - elapsed);
  const wait = sent ? Math.max(0, cooldown - elapsed) : 0;
  const locked = mistakes >= maxMistakes || limited;
  const expired = remaining === 0;
  const canSend = valid && !verification && !busy && !limited && !wait;
  const canConfirm = sent && !locked && !expired && !busy && code.length === 6;

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!limited) return;
    const day = 86_400_000;
    const untilMidnightKst = day - ((Date.now() + 9 * 3_600_000) % day);
    const timer = window.setTimeout(() => {
      setLimited(false);
      setEmailError('');
      setSentAt(undefined);
    }, untilMidnightKst);
    return () => window.clearTimeout(timer);
  }, [limited]);
  useEffect(() => {
    if (!verification) return;
    const timer = window.setTimeout(() => {
      onVerified(null);
      reportEmailError('이메일 인증이 만료됐어요. 다시 인증해 주세요.');
    }, verification.expiresIn * 1000);
    return () => window.clearTimeout(timer);
  }, [verification, onVerified, reportEmailError]);
  useEffect(() => {
    if (sentAt !== undefined) input.current?.focus();
  }, [sentAt]);

  function clearCode() {
    setCode('');
    setMistakes(0);
    setCodeError('');
  }

  async function send() {
    if (!canSend || active.current) return;
    const request = new AbortController();
    active.current = request;
    setBusy(true);
    setEmailError('');
    try {
      const result = await sendEmailCode(email, purpose, request.signal);
      if (request.signal.aborted) return;
      if (result.status === 'rate-limited') {
        reportEmailError('요청이 많아요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      if (result.status === 'limited') {
        setLimited(true);
        setEmailError(
          signup
            ? '오늘은 인증번호를 더 보낼 수 없어요 (하루 5회).'
            : '오늘 인증번호 발송 한도 5회를 모두 사용했어요. 내일 다시 시도해 주세요.',
        );
        return;
      }
      if (result.status === 'sent') clearCode();
      const age = result.status === 'cooldown' ? cooldown - result.seconds : 0;
      setSentAt(Date.now() - age * 1000);
    } catch {
      if (request.signal.aborted) return;
      reportEmailError('인증번호를 보내지 못했어요. 다시 시도해 주세요.');
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  async function confirm() {
    if (
      !canConfirm ||
      active.current ||
      secondsBetween(sentAt, Date.now()) >= ttl
    )
      return;
    const request = new AbortController();
    active.current = request;
    setBusy(true);
    try {
      const result = await confirmEmailCode(
        email,
        purpose,
        code,
        request.signal,
      );
      if (request.signal.aborted) return;
      if (result === 'EMAIL_CODE_MISMATCH') {
        setMistakes(mistakes + 1);
        if (mistakes + 1 >= maxMistakes) setCode('');
        setCodeError(
          signup
            ? `인증번호가 맞지 않아요 (${mistakes + 1}/${maxMistakes})`
            : `인증번호가 일치하지 않아요. (${mistakes + 1}/${maxMistakes})`,
        );
      } else if (result === 'EMAIL_CODE_EXPIRED') {
        setSentAt(Date.now() - ttl * 1000);
        setCode('');
      } else {
        onVerified(result);
        setSentAt(undefined);
        setEmailError('');
        clearCode();
      }
    } catch {
      if (request.signal.aborted) return;
      reportCodeError('인증번호를 확인하지 못했어요. 다시 시도해 주세요.');
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  const invalid = email.length > 0 && !valid;
  const invalidEmailMessage = '이메일 형식을 확인해 주세요.';
  const emailHelp = invalid
    ? signup
      ? undefined
      : invalidEmailMessage
    : emailError ||
      (sent ? (
        <span className={styles.sent}>
          인증번호를 보냈어요.
          {wait > 0 && ` ${wait}초 후 다시 보낼 수 있어요${signup ? '' : '.'}`}
        </span>
      ) : signup && !verification ? (
        '인증하기를 누르면 인증번호를 보내드려요'
      ) : undefined);

  function codeHelp() {
    if (limited)
      return signup
        ? '인증번호를 받을 수 없어 인증을 진행할 수 없어요'
        : '내일 새 인증번호를 받아 주세요.';
    if (locked)
      return signup
        ? '5번 틀려서 인증번호가 무효가 됐어요. 재전송으로 다시 받아 주세요'
        : '인증번호를 5회 잘못 입력했어요. 다시 받아 주세요.';
    if (expired)
      return signup
        ? '인증 시간이 지났어요. 인증번호를 다시 받아 주세요'
        : '인증 시간이 만료됐어요. 인증번호를 다시 받아 주세요.';
    if (codeError) return codeError;
    if (elapsed < 120)
      return signup
        ? '메일로 전송된 인증번호 6자리를 입력해 주세요'
        : '메일로 받은 인증번호 6자리를 입력해 주세요.';
    // 회원가입의 미수신 링크는 탭 순서에 맞춰 확인 버튼 뒤에 렌더링한다.
    if (signup) return null;
    return (
      <>
        메일이 오지 않았다면 스팸함과 이메일 주소를 확인해 주세요.
        <br />
        가입할 때 사용한 이메일을 입력해 주세요.
      </>
    );
  }

  const codeMessage = codeHelp();
  const showDelayedLinks = codeMessage === null;

  return (
    <>
      <div className={styles.field}>
        <TextField
          label='이메일'
          name='email'
          type='email'
          autoComplete='username'
          required
          placeholder={signup ? '이메일을 입력해 주세요' : 'name@email.com'}
          value={email}
          pattern={emailPattern.source}
          readOnly={!!verification || busy}
          error={invalid || (!!emailError && !(signup && limited))}
          aria-description={signup && invalid ? invalidEmailMessage : undefined}
          helperText={
            signup && limited ? (
              <span className={styles.expired}>{emailHelp}</span>
            ) : (
              emailHelp
            )
          }
          onChange={(event) => {
            setEmail(event.target.value);
            setValid(event.target.validity.valid);
            setSentAt(undefined);
            setLimited(false);
            setEmailError('');
            clearCode();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !verification) {
              event.preventDefault();
              void send();
            }
          }}
        />
        <div className={styles.actions}>
          <Button
            className={styles.action}
            size='small'
            variant={showCode ? 'outline' : 'dark'}
            disabled={!canSend}
            onClick={send}
          >
            {verification ? '인증 완료' : showCode ? '재전송' : '인증하기'}
          </Button>
        </div>
      </div>
      {showCode && (
        <div className={styles.field}>
          <TextField
            ref={input}
            label='인증번호'
            inputMode='numeric'
            autoComplete='one-time-code'
            placeholder={signup ? '인증번호 6자리' : '숫자 6자리'}
            required
            value={expired || locked ? '' : code}
            readOnly={locked || expired || busy}
            error={locked || expired || !!codeError}
            helperText={codeMessage}
            aria-describedby={showDelayedLinks ? delayedId : undefined}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
              setCodeError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void confirm();
              }
            }}
          />
          <div className={styles.actions}>
            {!locked && (
              <span
                role='timer'
                className={expired ? styles.expired : undefined}
              >
                {formatTime(remaining)}
              </span>
            )}
            <Button
              className={styles.action}
              size='small'
              variant='dark'
              disabled={!canConfirm}
              onClick={confirm}
            >
              확인
            </Button>
          </div>
          {showDelayedLinks && (
            <p id={delayedId} className={styles.delayed}>
              메일이 오지 않았나요? 스팸함을 확인해 주세요.
              <br />
              이미 가입한 이메일이라면{' '}
              <Link to='/login' state={state}>
                로그인
              </Link>
              이나{' '}
              <Link to='/forgot-password' state={state}>
                비밀번호 찾기
              </Link>
              를 이용해 주세요.
            </p>
          )}
        </div>
      )}
    </>
  );
}
