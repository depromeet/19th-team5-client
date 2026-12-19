import { signupMock } from '@/mocks/signupMock';
import { useAuthStore } from '@/stores/authStore';
import type { SignupDataSource } from '@/types/signup';
import { offlineAuth, sessionKey } from './client';
import { getApiErrorInfo } from './getApiErrorInfo';
import {
  getMember,
  type Member,
  onboard,
  saveMemberProgress,
} from './memberApi';
import { saveSignupDocuments } from './saveSignupDocuments';

export const signupApi: SignupDataSource = offlineAuth
  ? signupMock
  : {
      ...signupMock,
      async completeSignup({ nickname, avatar, careerId, resume }) {
        const email = useAuthStore.getState().email;
        const session = localStorage.getItem(sessionKey);
        function checkSession() {
          if (
            !email ||
            email !== useAuthStore.getState().email ||
            !session ||
            session !== localStorage.getItem(sessionKey)
          )
            throw new Error('Session changed');
        }
        checkSession();
        if (
          resume &&
          (resume.experiences.length ||
            resume.answers.length ||
            resume.files.length)
        ) {
          await navigator.locks.request(`moing:signup-documents:${email}`, () =>
            saveSignupDocuments(resume, checkSession),
          );
          checkSession();
        }
        let member: Member;
        try {
          member = await onboard(nickname, avatar === 'boy' ? 1 : 2, careerId);
        } catch (error) {
          if (getApiErrorInfo(error).code !== 'ALREADY_ONBOARDED') throw error;
          member = await getMember();
        }
        checkSession();
        if (member.email !== email) throw new Error('Session changed');
        const { pass } = await saveMemberProgress(member, resume);
        if (!pass) throw new Error('Incomplete member profile');
        return pass;
      },
    };
