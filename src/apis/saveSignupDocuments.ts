import type { ResumeSubmission } from '@/types/signup';
import { experiences, letters } from './profileApi';

async function saveMissing<T extends object>(
  drafts: T[],
  api: {
    list: () => Promise<T[]>;
    save: (id: undefined, draft: T) => Promise<T>;
  },
  checkSession: () => void,
) {
  if (!drafts.length) return;
  checkSession();
  const existing = await api.list();
  for (const draft of drafts) {
    // Match only submitted fields; the server also returns IDs and timestamps.
    const match = existing.findIndex((saved) => {
      for (const field in draft) {
        if (draft[field] !== saved[field]) return false;
      }
      return true;
    });
    if (match >= 0) existing.splice(match, 1);
    else {
      checkSession();
      await api.save(undefined, draft);
    }
  }
}

export async function saveSignupDocuments(
  resume: ResumeSubmission,
  checkSession: () => void,
) {
  const entries = resume.experiences.map(
    ({ start, end, title, role, description }) => ({
      title,
      role,
      description,
      startMonth: start.replace('.', '-'),
      endMonth: end ? end.replace('.', '-') : null,
    }),
  );
  await saveMissing(entries, experiences, checkSession);
  await saveMissing(
    resume.answers.map(({ text }) => ({ content: text })),
    letters,
    checkSession,
  );
}
