import { useEffect, useEffectEvent, useRef, useState } from 'react';

type VoiceState =
  | 'requesting'
  | 'connecting'
  | 'connected'
  | 'denied'
  | 'failed';

export function useRoomVoice(channel: WebSocket | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<VoiceState>('requesting');
  const [muted, setMuted] = useState(false);
  const [streams, setStreams] = useState<MediaStream[]>([]);
  const [remoteMuted, setRemoteMuted] = useState<Record<string, boolean>>({});
  const microphone = useRef<MediaStream | null>(null);
  const readMuted = useEffectEvent(() => muted);

  useEffect(() => {
    setStreams([]);
    setRemoteMuted({});
    if (!attempt || !channel) return;
    const ws = channel;
    let disposed = false;
    let joined = false;
    let peer: RTCPeerConnection | undefined;
    let iceTimeout: number | undefined;
    let offerQueue = Promise.resolve();
    setState('requesting');

    function send(type: string, payload?: object) {
      if (ws.readyState === WebSocket.OPEN)
        ws.send(JSON.stringify({ type, payload }));
    }
    function release() {
      window.clearTimeout(iceTimeout);
      if (joined) send('voice.leave');
      joined = false;
      const connection = peer;
      peer = undefined;
      connection?.close();
      for (const track of microphone.current?.getTracks() ?? []) track.stop();
      microphone.current = null;
    }
    function fail() {
      if (disposed) return;
      release();
      setStreams([]);
      setState('failed');
    }
    async function answer(
      connection: RTCPeerConnection,
      offerId: number,
      sdp: string,
    ) {
      if (peer !== connection) return;
      await connection.setRemoteDescription({ type: 'offer', sdp });
      if (peer !== connection || !microphone.current) return;
      if (
        !connection
          .getSenders()
          .some((sender) => sender.track?.kind === 'audio')
      ) {
        for (const track of microphone.current.getAudioTracks())
          connection.addTrack(track, microphone.current);
      }
      await connection.setLocalDescription(await connection.createAnswer());
      if (peer === connection && connection.localDescription)
        send('voice.answer', { offerId, sdp: connection.localDescription.sdp });
    }
    function onMessage(event: MessageEvent) {
      if (!joined || !peer) return;
      let message: { type?: string; payload?: Record<string, unknown> } | null;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      const payload = message?.payload;
      if (
        message?.type === 'voice.offer' &&
        typeof payload?.sdp === 'string' &&
        typeof payload.offerId === 'number' &&
        Number.isSafeInteger(payload.offerId)
      ) {
        const { offerId, sdp } = payload;
        const connection = peer;
        offerQueue = offerQueue
          .then(() => answer(connection, offerId, sdp))
          .catch(() => {
            if (peer === connection) fail();
          });
      } else if (
        message?.type === 'voice.muted' &&
        typeof payload?.participantId === 'string' &&
        typeof payload.muted === 'boolean'
      ) {
        const { participantId, muted } = payload;
        setRemoteMuted((current) => ({
          ...current,
          [participantId]: muted,
        }));
      } else if (message?.type === 'voice.error') fail();
    }
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (disposed || ws.readyState !== WebSocket.OPEN) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        microphone.current = stream;
        const connection = new RTCPeerConnection();
        peer = connection;
        for (const track of stream.getAudioTracks()) {
          track.enabled = !readMuted();
          track.onended = () => {
            if (peer === connection) fail();
          };
        }
        connection.ontrack = ({ streams: [remote], track }) => {
          if (!remote || peer !== connection) return;
          setStreams((current) => [
            ...current.filter((s) => s.id !== remote.id),
            remote,
          ]);
          const remove = () => {
            if (peer === connection)
              setStreams((current) => current.filter((s) => s !== remote));
          };
          track.addEventListener('ended', remove, { once: true });
          remote.addEventListener('removetrack', remove, { once: true });
        };
        connection.onicecandidate = ({ candidate }) => {
          if (peer === connection && candidate)
            send('voice.candidate', candidate.toJSON());
        };
        connection.onconnectionstatechange = () => {
          if (peer !== connection) return;
          if (connection.connectionState === 'connected') {
            window.clearTimeout(iceTimeout);
            iceTimeout = undefined;
            setState('connected');
          } else if (
            connection.connectionState === 'failed' ||
            connection.connectionState === 'disconnected'
          ) {
            setState('connecting');
            if (iceTimeout === undefined) {
              send('voice.restartIce');
              iceTimeout = window.setTimeout(fail, 10_000);
            }
          }
        };
        joined = true;
        setState('connecting');
        send('voice.join');
        if (readMuted()) send('voice.setMuted', { muted: true });
        iceTimeout = window.setTimeout(fail, 15_000);
      } catch (error) {
        if (disposed) return;
        fail();
        if (error instanceof DOMException && error.name === 'NotAllowedError')
          setState('denied');
      }
    }
    ws.addEventListener('message', onMessage);
    void start();
    return () => {
      disposed = true;
      ws.removeEventListener('message', onMessage);
      release();
    };
  }, [channel, attempt]);

  function toggleMute() {
    if (!microphone.current || channel?.readyState !== WebSocket.OPEN) return;
    const next = !muted;
    for (const track of microphone.current.getAudioTracks())
      track.enabled = !next;
    setMuted(next);
    channel.send(
      JSON.stringify({ type: 'voice.setMuted', payload: { muted: next } }),
    );
  }
  return {
    microphone: microphone.current,
    enabled: attempt > 0,
    state,
    muted,
    streams,
    remoteMuted,
    toggleMute,
    /** 음성에 참여한다. muted를 넘기면 그 음소거 상태로 시작한다. */
    join: (options?: { muted?: boolean }) => {
      if (options?.muted !== undefined) setMuted(options.muted);
      setAttempt((n) => n + 1);
    },
    joinMuted: () => {
      setMuted(true);
      setAttempt((n) => n + 1);
    },
    leave: () => {
      setAttempt(0);
      setMuted(false);
    },
  };
}
