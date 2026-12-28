import { useEffect, useRef, useState } from 'react';
import {
  confirmEmailCode,
  type Purpose,
  sendEmailCode,
  type Verification,
} from '@/apis/emailVerificationApi';
import { Button } from '@/components/common/Button';
import { TextField } from '@/components/common/TextField';
import { useNow } from '@/hooks/common/useNow';
import { useRequestError } from '@/hooks/common/useRequestError';
import { emailPattern } from '@/utils/authPassword';
import { formatTime } from '@/utils/formatTime';
import { secondsBetween } from '@/utils/time';
import { AuthToast } from '../AuthLayout';
import * as styles from './EmailVerification.css';

const ttl = 300;
const cooldown = 60;
const maxMistakes = 5;

export function EmailVerification({
  purpose,
  verification,
  onVerified,
}: {
  purpose: Purpose;
  verification: Verification | null;
  onVerified: (value: Verification | null) => void;
}) {
  const report = useRequestError();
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
  const sent = sentAt !== undefined;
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
      setEmailError('이메일 인증이 만료됐어요. 다시 인증해 주세요.');
    }, verification.expiresIn * 1000);
    return () => window.clearTimeout(timer);
  }, [verification, onVerified]);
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
        setEmailError('요청이 많아요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      if (result.status === 'limited') {
        setLimited(true);
        setEmailError(
          '오늘 인증번호 발송 한도 5회를 모두 사용했어요. 내일 다시 시도해 주세요.',
        );
        return;
      }
      if (result.status === 'sent') clearCode();
      const age = result.status === 'cooldown' ? cooldown - result.seconds : 0;
      setSentAt(Date.now() - age * 1000);
    } catch (error) {
      if (!request.signal.aborted)
        report(error, '인증번호를 보내지 못했어요', send);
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
          `인증번호가 일치하지 않아요. (${mistakes + 1}/${maxMistakes})`,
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
    } catch (error) {
      if (!request.signal.aborted)
        report(error, '인증번호를 확인하지 못했어요', confirm);
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  const invalid = email.length > 0 && !valid;
  const emailHelp = invalid
    ? '이메일 형식을 확인해 주세요.'
    : emailError ||
      (sent ? (
        <span className={styles.sent}>
          인증번호를 보냈어요.{wait > 0 && ` ${wait}초 후 다시 보낼 수 있어요.`}
        </span>
      ) : purpose === 'SIGNUP' && !verification ? (
        '인증하기를 누르면 인증번호를 보내드려요.'
      ) : undefined);
  const codeHelp = limited
    ? '내일 새 인증번호를 받아 주세요.'
    : locked
      ? '인증번호를 5회 잘못 입력했어요. 다시 받아 주세요.'
      : expired
        ? '인증 시간이 만료됐어요. 인증번호를 다시 받아 주세요.'
        : codeError ||
          (elapsed >= 120 ? (
            <>
              메일이 오지 않았다면 스팸함과 이메일 주소를 확인해 주세요.
              <br />
              {purpose === 'SIGNUP'
                ? '이미 가입했다면 로그인해 주세요.'
                : '가입할 때 사용한 이메일을 입력해 주세요.'}
            </>
          ) : (
            '메일로 받은 인증번호 6자리를 입력해 주세요.'
          ));
  return (
    <>
      <div className={styles.field}>
        <TextField
          label='이메일'
          name='email'
          type='email'
          autoComplete='username'
          required
          placeholder='name@email.com'
          value={email}
          pattern={emailPattern.source}
          readOnly={!!verification || busy}
          error={invalid || !!emailError}
          helperText={emailHelp}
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
            variant={sent ? 'outline' : 'dark'}
            disabled={!canSend}
            onClick={send}
          >
            {verification ? '인증 완료' : sent ? '재전송' : '인증하기'}
          </Button>
        </div>
      </div>
      {sent && (
        <div className={styles.field}>
          <TextField
            ref={input}
            label='인증번호'
            inputMode='numeric'
            autoComplete='one-time-code'
            placeholder='숫자 6자리'
            required
            value={expired || locked ? '' : code}
            readOnly={locked || expired || busy}
            error={locked || expired || !!codeError}
            helperText={codeHelp}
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
        </div>
      )}
      {verification && <AuthToast message='이메일 인증이 완료되었습니다.' />}
    </>
  );
}
