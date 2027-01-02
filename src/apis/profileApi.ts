import axios from 'axios';
import type { ResumeExperience } from '@/types/signup';
import { apiClient, sessionKey } from './client';

const me = '/api/v1/members/me';
export type Career = 'UNDER_1Y' | 'Y1_TO_3' | 'OVER_3Y';
export type Profile = {
  email: string;
  nickname: string;
  avatarId: 1 | 2;
  careerLevel: Career | null;
  intervieweeCount: number;
  interviewerCount: number;
  warningCount: number;
  createdAt: string;
};
export type Experience = {
  title: string;
  role: string;
  description: string;
  startMonth: string;
  endMonth: string | null;
};
export function experiencePayload({
  title,
  role,
  description,
  start,
  end,
}: ResumeExperience): Experience {
  return {
    title,
    role,
    description,
    startMonth: start.replace('.', '-'),
    endMonth: end ? end.replace('.', '-') : null,
  };
}
export type Letter = { content: string };
export type Portfolio = { id: number; fileName: string; sizeBytes: number };
export type Saved<T> = T & { id: number };

export const getProfile = async (signal: AbortSignal) =>
  (await apiClient.get<Profile>(me, { signal })).data;
export const editProfile = async (
  changes: Pick<Profile, 'avatarId' | 'careerLevel'>,
) =>
  (
    await apiClient.patch<Profile>(
      me,
      {
        avatarId: changes.avatarId,
        careerLevel: changes.careerLevel ?? undefined,
      },
      { headers: { 'Content-Type': 'application/merge-patch+json' } },
    )
  ).data;

export function matchesDocument<T extends object>(saved: T, draft: T) {
  for (const field in draft) {
    if (draft[field] !== saved[field]) return false;
  }
  return true;
}

function documents<T extends object>(path: string) {
  const url = `${me}/${path}`;
  const list = async (signal?: AbortSignal) =>
    (await apiClient.get<{ items: Saved<T>[] }>(url, { signal })).data.items;
  return {
    list,
    save: async (id: number | undefined, data: T, before?: number[]) => {
      if (id !== undefined)
        return (await apiClient.patch<Saved<T>>(`${url}/${id}`, data)).data;
      if (before) {
        const session = localStorage.getItem(sessionKey);
        const saved = (await list()).find(
          (item) => !before.includes(item.id) && matchesDocument(item, data),
        );
        if (session !== localStorage.getItem(sessionKey))
          throw new Error('Session changed');
        if (saved) return saved;
      }
      return (await apiClient.post<Saved<T>>(url, data)).data;
    },
    remove: async (id: number) => {
      await apiClient.delete(`${url}/${id}`);
    },
  };
}
export const experiences = documents<Experience>('experiences');
export const letters = documents<Letter>('cover-letters');
const portfolios = `${me}/portfolios`;
export const listFiles = async (signal?: AbortSignal) =>
  (await apiClient.get<{ items: Portfolio[] }>(portfolios, { signal })).data
    .items;
export async function uploadFile(
  file: File,
  progress: (percent: number) => void,
  signal?: AbortSignal,
  onCompleting?: (id: number) => void,
) {
  const session = localStorage.getItem(sessionKey);
  const {
    data: { id, upload },
  } = await apiClient.post<{
    id: number;
    upload: {
      url: string;
      method: string;
      headers: Record<string, string>;
      expiresAt: string;
    };
  }>(portfolios, { fileName: file.name, sizeBytes: file.size }, { signal });
  try {
    if (
      upload.method !== 'PUT' ||
      new URL(upload.url).protocol !== 'https:' ||
      !(Date.parse(upload.expiresAt) > Date.now())
    )
      throw new Error('Invalid upload link');
    // 서명된 저장소 주소에 회원 API의 인증 헤더를 보내지 않는다.
    await axios.put(upload.url, file, {
      signal,
      headers: upload.headers,
      onUploadProgress: ({ progress: fraction }) => {
        if (fraction !== undefined) progress(Math.round(fraction * 100));
      },
    });
  } catch (error) {
    if (session === localStorage.getItem(sessionKey))
      await deleteFile(id).catch(() => undefined);
    throw error;
  }
  if (session !== localStorage.getItem(sessionKey))
    throw new Error('Session changed');
  onCompleting?.(id);
  return (
    await apiClient.post<Portfolio>(`${portfolios}/${id}/complete`, undefined, {
      signal,
    })
  ).data;
}
export async function getFileLink(id: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<{
    url?: string;
    downloadUrl?: string;
    expiresAt: string;
  }>(`${portfolios}/${id}/file`, { signal });
  return {
    downloadUrl: data.url ?? data.downloadUrl ?? '',
    expiresAt: data.expiresAt,
  };
}
async function fileUrl(id: number) {
  const data = await getFileLink(id);
  const target = new URL(data.downloadUrl);
  if (
    target.protocol !== 'https:' ||
    !(Date.parse(data.expiresAt) > Date.now())
  )
    throw new Error('Invalid download link');
  return target.href;
}
export async function openFile(id: number) {
  window.location.assign(await fileUrl(id));
}

// 가입 재시도 시 같은 이름·크기의 다른 파일을 건너뛰지 않도록 내용도 대조한다.
export async function matchesFile(id: number, file: File) {
  const { data } = await axios.get<ArrayBuffer>(await fileUrl(id), {
    responseType: 'arraybuffer',
  });
  if (data.byteLength !== file.size) return false;
  const saved = new Uint8Array(data);
  return new Uint8Array(await file.arrayBuffer()).every(
    (byte, i) => byte === saved[i],
  );
}
export async function deleteFile(id: number) {
  await apiClient.delete(`${portfolios}/${id}`);
}
