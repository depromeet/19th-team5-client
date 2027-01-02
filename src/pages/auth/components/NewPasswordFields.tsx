import { type SyntheticEvent, useRef, useState } from 'react';
import type { Purpose } from '@/apis/emailVerificationApi';
import { TextField } from '@/components/common/TextField';
import { passwordHint, passwordPattern } from '@/utils/authPassword';

export function NewPasswordFields({ purpose }: { purpose: Purpose }) {
  const signup = purpose === 'SIGNUP';
  const label = signup ? '비밀번호' : '새 비밀번호';
  const mismatchMessage = signup
    ? '비밀번호가 일치하지 않아요'
    : '비밀번호가 서로 달라요';
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  function showPasswordError(event: SyntheticEvent<HTMLInputElement>) {
    setPasswordInvalid(event.currentTarget.validity.patternMismatch);
  }

  function validateConfirmation() {
    const confirmation = confirmationRef.current;
    if (!confirmation) return;
    const differs =
      confirmation.value !== '' &&
      confirmation.value !== passwordRef.current?.value;
    confirmation.setCustomValidity(differs ? mismatchMessage : '');
    setMismatch(differs);
  }

  return (
    <>
      <TextField
        ref={passwordRef}
        label={label}
        type='password'
        showPasswordToggle={!signup}
        name='password'
        autoComplete='new-password'
        placeholder={passwordHint}
        title={signup ? undefined : passwordHint}
        aria-description={signup ? passwordHint : undefined}
        pattern={passwordPattern.source}
        required
        error={passwordInvalid}
        helperText={!signup && passwordInvalid ? passwordHint : undefined}
        onBlur={showPasswordError}
        onInvalid={showPasswordError}
        onChange={(event) => {
          if (passwordInvalid) showPasswordError(event);
          validateConfirmation();
        }}
      />
      <TextField
        ref={confirmationRef}
        label={`${label} 확인`}
        type='password'
        showPasswordToggle={!signup}
        name='confirmation'
        autoComplete='new-password'
        placeholder={
          signup
            ? '비밀번호를 한 번 더 입력해 주세요'
            : '비밀번호를 다시 입력해 주세요'
        }
        required
        onChange={validateConfirmation}
        error={mismatch}
        helperText={mismatch ? mismatchMessage : undefined}
      />
    </>
  );
}
