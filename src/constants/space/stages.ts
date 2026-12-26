import type { StageArea, StageSeat, StageSpawn } from '@/types/space/stage';

// 새 GLB의 바닥과 가구를 10cm 간격으로 투영한 격자. x0, y0는 남서쪽 모서리다.
function room(name: string, x0: number, y0: number, nx: number, ny: number) {
  const path = `/models/moing/${name}`;
  const cell = 0.1;
  return {
    url: `${path}.glb`,
    area: {
      x: x0,
      y: y0,
      width: nx * cell,
      depth: ny * cell,
    } satisfies StageArea,
    walkGrid: { url: `${path}.bin`, x0, y0, nx, ny, cell },
  };
}

export const lobbyStage = {
  ...room('atrium', -9.4, -9, 188, 151),
  entrance: { x: 0, y: -6 },
  kiosk: {
    screen: { x: 0, y: 4.6 },
    visitorSpot: { x: 0, y: 3.35 },
  },
  practiceDoor: { x: -5.4, y: 4.5 },
  powderDoor: { x: 5.4, y: 4.5 },
  bitnari: { x: -3.5, y: 2 },
  hamster: { x: 2.6, y: -3.2 },
};

export const powderStage = {
  ...room('powder', -3, -4, 60, 73),
  entrance: { x: 0, y: -3 },
};

// 기존 추적 카메라가 접수대 앞을 비추도록 대기실을 반 바퀴 돌려 배치했다.
const waitingRoom = {
  ...room('waiting', -5.35, -4.2, 107, 86),
  seats: [
    { x: -2.5, y: 2, z: 0.51, rotz: 0 },
    { x: -4, y: 0.5, z: 0.51, rotz: 90 },
    { x: -1, y: 0.5, z: 0.51, rotz: -90 },
    { x: -2.5, y: -1, z: 0.51, rotz: 180 },
    { x: 4.34, y: 0.4, z: 0.62, rotz: -90 },
    { x: 4.34, y: 2, z: 0.62, rotz: -90 },
  ] satisfies StageSeat[],
};

export const candWait01Stage = {
  ...waitingRoom,
  hrDesk: {
    staffSeat: { x: 3.1, y: -3.23, z: 0.56, rotz: 180 },
    visitorSpot: { x: 2.6, y: -1.05 },
  },
};

export const intWait01Stage = {
  ...waitingRoom,
  spawn: { x: 0.1, y: 2, rotz: 0 } satisfies StageSpawn,
};

export const interview01AStage = {
  ...room('interview', -3, -4, 60, 73),
  seats: {
    Seat_Candidate_L: { x: -0.92, y: -0.72, z: 0.46, rotz: 90 },
    Seat_Candidate_R: { x: -0.92, y: 0.72, z: 0.46, rotz: 90 },
    Seat_Interviewer_L: { x: 1.56, y: -0.72, z: 0.52, rotz: -90 },
    Seat_Interviewer_R: { x: 1.56, y: 0.72, z: 0.52, rotz: -90 },
  } satisfies Record<string, StageSeat>,
  spawn: { x: -0.92, y: -3.1, rotz: 180 } satisfies StageSpawn,
};
