// FIXME(#91): Remove the demo settings and controls after the demo.
const configuredIds =
  import.meta.env.VITE_DEMO_ROOM_IDS ?? import.meta.env.VITE_DEMO_ROOM_ID ?? '';

const demoRoomIds = new Set(
  configuredIds
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean),
);

export function isDemoRoom(roomId: string | number) {
  return demoRoomIds.has(String(roomId));
}
