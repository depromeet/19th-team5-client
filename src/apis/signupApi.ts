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

const levels = new Map([
  ['entry', 'UNDER_1Y'],
  ['one-to-three', 'Y1_TO_3'],
  ['three-plus', 'OVER_3Y'],
]);

export const signupApi: SignupDataSource = offlineAuth
  ? signupMock
  : {
      ...signupMock,
      async completeSignup({ nickname, avatar, careerId, resume }) {
        const email = useAuthStore.getState().email;
        const level = levels.get(careerId);
        if (!level) throw new Error('Invalid career level');
        let member: Member;
        try {
          member = await onboard(nickname, avatar === 'boy' ? 1 : 2, level);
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
