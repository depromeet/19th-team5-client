import type {
  BlenderPoint,
  StageLayout,
  StageSeat,
  StageSpawn,
} from '@/types/space/stage';

/**
 * 로비(main.glb). 이 GLB에는 로비와 면접자·면접관 복도, 파우더룸·카페가 한 공간으로 이어져 있다.
 * 걷기 격자는 로비 구역(areas.lobby)만 써서, 북서쪽 파우더룸 입구에서는 더 들어가지 못한다.
 * 복도 입구는 디자이너 데이터에서도 차단봉으로 막혀 있다. 로비에서는 아직 앉지 않아서 좌석은 옮기지 않았다.
 * 좌표는 scene_data.json(areas.lobby · resv)과 GLB의 키오스크 화면 위치를 Blender 좌표 그대로 옮겼다.
 * 로비는 월드 x 0~28, y 0~20에 있다.
 */
export const lobbyStage = {
  url: '/models/MOING_interview_center/glb_web_compressed/main.glb',
  area: { x: 0, y: 0, width: 28, depth: 20 },
  walkGrid: {
    url: '/models/MOING_interview_center/data/walk_grid/grid_lobby.bin',
    x0: 0,
    y0: 0,
    nx: 280,
    ny: 200,
    cell: 0.1,
  },
  /**
   * 남쪽 정문(x 12~16)으로 들어와 처음 서는 자리. 로비 가운데이고,
   * 디자이너가 방 스폰(links[].spawn)을 둔 것처럼 문에서 1.2m 안쪽이다.
   */
  entrance: { x: 14, y: 1.2 },
  /**
   * 리셉션 데스크의 예약 키오스크. 화면 3대가 1.67m 간격으로 나란히 있다.
   * 가운데 화면(screen)과 그 앞에 서서 쓰는 자리(resv의 가운데)
   */
  kiosk: {
    screen: { x: 12.9, y: 17.43 },
    visitorSpot: { x: 12.9, y: 16.25 },
  },
} as const satisfies Omit<StageLayout, 'seats'> & {
  entrance: BlenderPoint;
  kiosk: { screen: BlenderPoint; visitorSpot: BlenderPoint };
};

/**
 * 면접자와 면접관 대기실은 같은 새 베이크 GLB를 쓴다.
 * 원본 모델의 로컬 좌표를 기준으로 좌석·이동 격자·김대리 위치를 다시 맞췄다.
 * 좌표는 기존 StageLayout과 같은 Blender (x, -glTF z, 높이) 규칙을 유지한다.
 */
export const waitingRoomStage = {
  url: '/models/MOING_interview_center/waiting/moing-waiting.glb',
  backgroundImage: '/models/MOING_interview_center/waiting/welcome.jpg',
  area: { x: -5.5, y: -8.3, width: 11, depth: 12.8 },
  walkGrid: {
    url: '/models/MOING_interview_center/waiting/walk_grid.bin',
    x0: -5.5,
    y0: -8.3,
    nx: 110,
    ny: 128,
    cell: 0.1,
  },
  seats: {
    tableNorth: { x: 2.47, y: 0.95, z: 0.47, rotz: 0 },
    tableWest: { x: 0.96, y: -0.55, z: 0.47, rotz: 90 },
    tableEast: { x: 3.98, y: -0.55, z: 0.47, rotz: -90 },
    tableSouth: { x: 2.48, y: -2.06, z: 0.47, rotz: 180 },
    loungeLeft: { x: -4.35, y: -0.33, z: 0.47, rotz: 90 },
    loungeRight: { x: -4.35, y: -2.06, z: 0.47, rotz: 90 },
  },
  hrDesk: {
    staffSeat: { x: -3.09, y: 3.2, z: 0.5, rotz: 0 },
    visitorSpot: { x: -1, y: 0.65 },
  },
  spawn: { x: -0.1, y: 1, rotz: -39 },
} as const satisfies StageLayout & {
  backgroundImage: string;
  hrDesk: { staffSeat: StageSeat; visitorSpot: BlenderPoint };
  spawn: StageSpawn;
};

/**
 * 면접실 A(interview_01_A, 오크 슬랫 벽). 면접자 의자 2개가 동쪽 면접관 테이블을 마주 본다.
 * 좌표는 scene_data.json(areas.interview_01_A · links의 「면접실 01」 spawn)을 Blender 좌표 그대로 옮겼다.
 * 디자이너 웹 시뮬레이션도 면접 순서가 되면 이 방으로 들어간다. 이 방은 월드 x 132~142에 있다.
 */
export const interview01AStage = {
  url: '/models/MOING_interview_center/glb_web_compressed/interview_01_A.glb',
  area: { x: 132, y: 0, width: 10, depth: 9.5 },
  walkGrid: {
    url: '/models/MOING_interview_center/data/walk_grid/grid_interview_01_A.bin',
    x0: 132,
    y0: 0,
    nx: 100,
    ny: 95,
    cell: 0.1,
  },
  seats: {
    Seat_Candidate_L: { x: 136.325, y: 3.9, z: 0.5, rotz: 90 },
    Seat_Candidate_R: { x: 136.325, y: 5.6, z: 0.5, rotz: 90 },
    Seat_Interviewer_L: { x: 140.73, y: 3.9, z: 0.535, rotz: -90 },
    Seat_Interviewer_R: { x: 140.73, y: 5.6, z: 0.535, rotz: -90 },
  },
  /** 남쪽 문으로 들어와 서는 자리. 방 안쪽(북쪽)을 본다. */
  spawn: { x: 137, y: 1.2, rotz: 180 },
} as const satisfies StageLayout & { spawn: StageSpawn };
