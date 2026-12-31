const profileImages: Partial<Record<number, string>> = {
  1: '/images/signup/boyProfile.png',
  2: '/images/signup/girlProfile.png',
};
const defaultProfileImage = '/images/signup/boyProfile.png';

/** 서버 아바타 번호(1·2)의 프로필 사진. 탈퇴했거나 모르는 아바타는 기본 얼굴을 쓴다. */
export function avatarProfileImage(avatarId: number | null) {
  return (avatarId !== null && profileImages[avatarId]) || defaultProfileImage;
}
