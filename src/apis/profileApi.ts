import { apiClient } from './client';

const me = '/api/v1/members/me';
export type Career = 'UNDER_1Y' | 'Y1_TO_3' | 'OVER_3Y';
export type Profile = {
  email: string;
  nickname: string;
  avatarId: 1 | 2;
  careerLevel: Career;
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
export type Letter = { content: string };
export type Portfolio = { id: number; fileName: string; sizeBytes: number };
export type Saved<T> = T & { id: number };

export const getProfile = async (signal: AbortSignal) =>
  (await apiClient.get<Profile>(me, { signal })).data;
export const editProfile = async (
  changes: Pick<Profile, 'avatarId' | 'careerLevel'>,
) => (await apiClient.patch<Profile>(me, changes)).data;

function documents<T>(path: string) {
  const url = `${me}/${path}`;
  return {
    list: async (signal?: AbortSignal) =>
      (await apiClient.get<{ items: Saved<T>[] }>(url, { signal })).data.items,
    save: async (id: number | undefined, data: T) =>
      id === undefined
        ? (await apiClient.post<Saved<T>>(url, data)).data
        : (await apiClient.patch<Saved<T>>(`${url}/${id}`, data)).data,
    remove: async (id: number) => {
      await apiClient.delete(`${url}/${id}`);
    },
  };
}
export const experiences = documents<Experience>('experiences');
export const letters = documents<Letter>('cover-letters');
const portfolios = `${me}/portfolios`;
export const listFiles = async (signal: AbortSignal) =>
  (await apiClient.get<{ items: Portfolio[] }>(portfolios, { signal })).data
    .items;
export async function uploadFile(
  file: File,
  progress: (percent: number) => void,
  signal?: AbortSignal,
) {
  const data = new FormData();
  data.append('file', file);
  return (
    await apiClient.post<Portfolio>(portfolios, data, {
      signal,
      onUploadProgress: ({ progress: fraction }) => {
        if (fraction !== undefined) progress(Math.round(fraction * 100));
      },
    })
  ).data;
}
export async function getFileLink(id: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<{
    downloadUrl: string;
    expiresAt: string;
  }>(`${portfolios}/${id}/file`, { signal });
  return data;
}
export async function openFile(id: number) {
  const data = await getFileLink(id);
  const target = new URL(data.downloadUrl);
  if (
    target.protocol !== 'https:' ||
    !(Date.parse(data.expiresAt) > Date.now())
  )
    throw new Error('Invalid download link');
  window.location.assign(target.href);
}
export async function deleteFile(id: number) {
  await apiClient.delete(`${portfolios}/${id}`);
}
