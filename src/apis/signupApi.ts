import axios from 'axios';
import { signupMock } from '@/mocks/signupMock';
import { useAuthStore } from '@/stores/authStore';
import type { SignupDataSource } from '@/types/signup';
import { offlineAuth } from './client';
import {
  getMember,
  type Member,
  onboard,
  saveMemberProgress,
} from './memberApi';

export const signupApi: SignupDataSource = offlineAuth
  ? signupMock
  : {
      ...signupMock,
      async completeSignup({ nickname, avatar, careerId, resume }) {
        const email = useAuthStore.getState().email;
        let member: Member;
        try {
          member = await onboard(nickname, avatar === 'boy' ? 1 : 2, careerId);
        } catch (error) {
          if (
            !axios.isAxiosError(error) ||
            error.response?.data?.code !== 'ALREADY_ONBOARDED'
          )
            throw error;
          member = await getMember();
        }
        if (
          !email ||
          member.email !== email ||
          email !== useAuthStore.getState().email
        )
          throw new Error('Session changed');
        const { pass } = await saveMemberProgress(member, resume);
        if (!pass) throw new Error('Incomplete member profile');
        return pass;
      },
    };
