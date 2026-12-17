import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Hand,
  LayoutGrid,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  Send,
  Settings,
  Smile,
  Unlock,
  UserCheck,
  Users,
  UserX,
  Video,
  VideoOff,
  Wifi,
  X,
} from "lucide-react";
import { api, meetingApi, type MeetingRoomItem } from "@/lib/api";
import { DitherButton } from "@/components/dithercn/dither-button";

interface MeetingRoomProps {
  room: MeetingRoomItem;
  currentUsername: string;
  onLeave: () => void;
  onRoomUpdated?: (room: MeetingRoomItem) => void;
}

interface PeerState {
  peerId: string;
  username: string;
  stream?: MediaStream;
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
  handRaised: boolean;
  speaking: boolean;
}

interface WaitingEntry {
  peerId: string;
  username: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  sender: string;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const REACTIONS = ["👍", "👏", "🎉", "❤️", "🔥"];

function getWsUrl(): string {
  const base = (api.defaults.baseURL || "/api").replace(/\/+$/, "");
  const root = base.endsWith("/api") ? base.slice(0, -4) : base;
  if (root.startsWith("https://")) return `wss://${root.slice(8)}/ws-raw`;
  if (root.startsWith("http://")) return `ws://${root.slice(7)}/ws-raw`;
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${root}/ws-raw`;
}

function VideoTile({
  stream,
  label,
  muted,
  camOn,
  micOn,
  speaking,
  handRaised,
  screenSharing,
  isSelf,
  large,
}: {
  stream?: MediaStream;
  label: string;
  muted?: boolean;
  camOn: boolean;
  micOn: boolean;
  speaking: boolean;
  handRaised: boolean;
  screenSharing: boolean;
  isSelf?: boolean;
  large?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-zinc-950 transition-all ${
        speaking ? "border-emerald-400 ring-2 ring-emerald-500/40" : "border-zinc-800"
      } ${large ? "h-[430px]" : "h-56 sm:h-64"}`}
    >
      {stream && (camOn || screenSharing) ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className={`h-full w-full ${screenSharing ? "object-contain bg-black" : "object-cover"} ${
            isSelf && !screenSharing ? "-scale-x-100" : ""
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-zinc-900/70">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-xl font-bold uppercase text-zinc-200">
            {label.slice(0, 2)}
          </div>
          {stream && !muted && <audio ref={videoRef as unknown as React.RefObject<HTMLAudioElement>} autoPlay />}
        </div>
      )}

      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-medium text-zinc-100 backdrop-blur">
          <span>{label}{isSelf ? " (You)" : ""}</span>
          {screenSharing && (
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
              Screen
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {handRaised && (
            <span className="rounded-full bg-amber-500/90 p-1 text-black" title="Hand raised">
              <Hand className="h-3.5 w-3.5" />
            </span>
          )}
          <span
            className={`rounded-full p-1 ${
              micOn ? "bg-black/70 text-emerald-400" : "bg-red-500/80 text-white"
            }`}
          >
            {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
          </span>
        </div>
      </div>
    </div>
  );
}

export function MeetingRoom({
  room: initialRoom,
  currentUsername,
  onLeave,
  onRoomUpdated,
}: MeetingRoomProps) {
  const [room, setRoom] = useState<MeetingRoomItem>(initialRoom);
  const isHost = room.hostUsername.toLowerCase() === currentUsername.toLowerCase();

  const [admitted, setAdmitted] = useState<boolean>(
    isHost || !initialRoom.waitingRoomEnabled,
  );
  const [deniedReason, setDeniedReason] = useState<string | null>(
    !isHost && initialRoom.locked ? "This meeting room is locked by the host." : null,
  );
  const [waitingList, setWaitingList] = useState<WaitingEntry[]>([]);
  const [peers, setPeers] = useState<Record<string, PeerState>>({});
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [selfSpeaking, setSelfSpeaking] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "speaker">("grid");
  const [sidePanel, setSidePanel] = useState<"none" | "chat" | "participants" | "devices">("none");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [networkState, setNetworkState] = useState<"good" | "fair" | "reconnecting">("good");
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [recording, setRecording] = useState(false);

  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState<string>("");
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [mediaReady, setMediaReady] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Record<string, RTCPeerConnection>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const stompReadyRef = useRef(false);
  const peerIdRef = useRef(`peer-${Math.random().toString(36).slice(2, 9)}`);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const reconnectAttemptRef = useRef(0);

  const sendSignal = useCallback(
    (payload: Record<string, unknown>) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN || !stompReadyRef.current) return;
      const body = JSON.stringify({
        ...payload,
        senderPeerId: peerIdRef.current,
        senderUsername: currentUsername,
      });
      ws.send(
        `SEND\ndestination:/app/meeting/${room.roomCode}/signal\ncontent-type:application/json\n\n${body}\0`,
      );
    },
    [currentUsername, room.roomCode],
  );

  // Initialize local camera/mic and enumerate devices
  const initMedia = useCallback(
    async (audioDeviceId?: string, videoDeviceId?: string) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true,
          video: videoDeviceId ? { deviceId: { exact: videoDeviceId } } : true,
        });
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        localStreamRef.current = stream;
        setLocalStream(stream);

        stream.getAudioTracks().forEach((t) => {
          t.enabled = micOn;
        });
        stream.getVideoTracks().forEach((t) => {
          t.enabled = camOn;
        });

        // Replace tracks on active peer connections
        Object.values(pcsRef.current).forEach((pc) => {
          const senders = pc.getSenders();
          stream.getTracks().forEach((track) => {
            const match = senders.find((s) => s.track?.kind === track.kind);
            if (match) match.replaceTrack(track);
            else pc.addTrack(track, stream);
          });
        });

        const devices = await navigator.mediaDevices.enumerateDevices();
        setAudioDevices(devices.filter((d) => d.kind === "audioinput"));
        setVideoDevices(devices.filter((d) => d.kind === "videoinput"));
      } catch {
        // Fallback: audio-only or viewer-only if camera/mic blocked
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
          localStreamRef.current = audioOnly;
          setLocalStream(audioOnly);
          setCamOn(false);
        } catch {
          setMicOn(false);
          setCamOn(false);
        }
      } finally {
        setMediaReady(true);
      }
    },
    [],
  );

  useEffect(() => {
    if (deniedReason) return;
    initMedia();
    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      Object.values(pcsRef.current).forEach((pc) => pc.close());
    };
  }, [deniedReason, initMedia]);

  // Speaking volume detector for self
  useEffect(() => {
    if (!localStream || !micOn) {
      setSelfSpeaking(false);
      return;
    }
    const audioTrack = localStream.getAudioTracks()[0];
    if (!audioTrack) return;
    let ctx: AudioContext | null = null;
    let timer: number | undefined;
    try {
      ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(new MediaStream([audioTrack]));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      timer = window.setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setSelfSpeaking(avg > 18);
      }, 250);
    } catch {
      // AudioContext unavailable
    }
    return () => {
      if (timer) window.clearInterval(timer);
      ctx?.close().catch(() => {});
    };
  }, [localStream, micOn]);

  // Broadcast active speaking state to peers
  useEffect(() => {
    if (!admitted) return;
    sendSignal({ type: "speaking", speaking: selfSpeaking });
  }, [admitted, selfSpeaking, sendSignal]);

  const createPeerConnection = useCallback(
    (remotePeerId: string, remoteUsername: string) => {
      if (pcsRef.current[remotePeerId]) return pcsRef.current[remotePeerId];
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcsRef.current[remotePeerId] = pc;

      const stream = localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendSignal({
            type: "ice",
            targetPeerId: remotePeerId,
            candidate: e.candidate,
          });
        }
      };

      pc.ontrack = (e) => {
        const remoteStream = e.streams[0] || new MediaStream([e.track]);
        setPeers((prev) => ({
          ...prev,
          [remotePeerId]: {
            ...(prev[remotePeerId] || {
              peerId: remotePeerId,
              username: remoteUsername,
              micOn: true,
              camOn: true,
              screenSharing: false,
              handRaised: false,
              speaking: false,
            }),
            stream: remoteStream,
          },
        }));
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          pc.restartIce();
          setNetworkState("fair");
        } else if (pc.connectionState === "connected") {
          setNetworkState("good");
        }
      };

      return pc;
    },
    [sendSignal],
  );

  // STOMP WebSocket signaling + auto-reconnect (waits for mediaReady so tracks exist before offer/answer)
  useEffect(() => {
    if (deniedReason || !mediaReady) return;
    let closed = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (closed) return;
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (closed) return;
        reconnectAttemptRef.current = 0;
        setNetworkState("good");
        ws.send("CONNECT\naccept-version:1.2\nhost:mygit\n\n\0");
      };

      ws.onmessage = async (event) => {
        if (closed || typeof event.data !== "string") return;
        const frames = event.data.split("\0").filter(Boolean);
        for (const frame of frames) {
          if (frame.startsWith("CONNECTED")) {
            stompReadyRef.current = true;
            ws.send(
              `SUBSCRIBE\nid:sub-mtg-${room.roomCode}\ndestination:/topic/meeting/${room.roomCode}\n\n\0`,
            );
            if (admitted) {
              meetingApi.recordParticipant(room.roomCode, currentUsername).catch(() => {});
              sendSignal({ type: "join", micOn, camOn, screenSharing, handRaised });
            } else {
              sendSignal({ type: "join-request" });
            }
          } else if (frame.startsWith("MESSAGE")) {
            const idx = frame.indexOf("\n\n");
            if (idx === -1) continue;
            try {
              const msg = JSON.parse(frame.slice(idx + 2).trim());
              if (msg.senderPeerId === peerIdRef.current) continue;
              if (msg.targetPeerId && msg.targetPeerId !== peerIdRef.current) continue;

              const rPeerId = String(msg.senderPeerId || "");
              const rUser = String(msg.senderUsername || "Guest");

              switch (msg.type) {
                case "join-request":
                  if (isHost) {
                    setWaitingList((prev) =>
                      prev.some((w) => w.peerId === rPeerId)
                        ? prev
                        : [...prev, { peerId: rPeerId, username: rUser }],
                    );
                  }
                  break;

                case "admit":
                  setAdmitted(true);
                  meetingApi.recordParticipant(room.roomCode, currentUsername).catch(() => {});
                  sendSignal({ type: "join", micOn, camOn, screenSharing, handRaised });
                  break;

                case "deny":
                  setDeniedReason("The host declined your request to join.");
                  break;

                case "join": {
                  setPeers((prev) => ({
                    ...prev,
                    [rPeerId]: {
                      peerId: rPeerId,
                      username: rUser,
                      stream: prev[rPeerId]?.stream,
                      micOn: Boolean(msg.micOn ?? true),
                      camOn: Boolean(msg.camOn ?? true),
                      screenSharing: Boolean(msg.screenSharing),
                      handRaised: Boolean(msg.handRaised),
                      speaking: false,
                    },
                  }));
                  const pc = createPeerConnection(rPeerId, rUser);
                  const offer = await pc.createOffer();
                  await pc.setLocalDescription(offer);
                  sendSignal({ type: "offer", targetPeerId: rPeerId, sdp: offer });
                  break;
                }

                case "offer": {
                  setPeers((prev) => ({
                    ...prev,
                    [rPeerId]: {
                      ...(prev[rPeerId] || {
                        peerId: rPeerId,
                        username: rUser,
                        micOn: true,
                        camOn: true,
                        screenSharing: false,
                        handRaised: false,
                        speaking: false,
                      }),
                    },
                  }));
                  const pc = createPeerConnection(rPeerId, rUser);
                  await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
                  const answer = await pc.createAnswer();
                  await pc.setLocalDescription(answer);
                  sendSignal({ type: "answer", targetPeerId: rPeerId, sdp: answer });
                  break;
                }

                case "answer": {
                  const pc = pcsRef.current[rPeerId];
                  if (pc) await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
                  break;
                }

                case "ice": {
                  const pc = pcsRef.current[rPeerId];
                  if (pc && msg.candidate) {
                    await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
                  }
                  break;
                }

                case "media-state":
                  setPeers((prev) =>
                    prev[rPeerId]
                      ? {
                          ...prev,
                          [rPeerId]: {
                            ...prev[rPeerId],
                            micOn: msg.micOn ?? prev[rPeerId].micOn,
                            camOn: msg.camOn ?? prev[rPeerId].camOn,
                            screenSharing: msg.screenSharing ?? prev[rPeerId].screenSharing,
                            handRaised: msg.handRaised ?? prev[rPeerId].handRaised,
                          },
                        }
                      : prev,
                  );
                  break;

                case "speaking":
                  setPeers((prev) =>
                    prev[rPeerId]
                      ? {
                          ...prev,
                          [rPeerId]: {
                            ...prev[rPeerId],
                            speaking: Boolean(msg.speaking),
                          },
                        }
                      : prev,
                  );
                  break;

                case "chat":
                  setChatMessages((prev) => [
                    ...prev,
                    {
                      id: `${Date.now()}-${Math.random()}`,
                      sender: rUser,
                      text: String(msg.text || ""),
                      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    },
                  ]);
                  break;

                case "reaction": {
                  const id = `${Date.now()}-${Math.random()}`;
                  setReactions((prev) => [...prev, { id, emoji: String(msg.emoji || "👍"), sender: rUser }]);
                  window.setTimeout(() => {
                    setReactions((prev) => prev.filter((r) => r.id !== id));
                  }, 2600);
                  break;
                }

                case "host-mute":
                  localStreamRef.current?.getAudioTracks().forEach((t) => {
                    t.enabled = false;
                  });
                  setMicOn(false);
                  sendSignal({ type: "media-state", micOn: false, camOn, screenSharing, handRaised });
                  break;

                case "host-kick":
                  setDeniedReason("You were removed from the meeting by the host.");
                  break;

                case "room-lock":
                  setRoom((prev) => ({ ...prev, locked: Boolean(msg.locked) }));
                  break;

                case "room-ended":
                  setDeniedReason("The host ended this meeting for all participants.");
                  break;

                case "leave":
                  pcsRef.current[rPeerId]?.close();
                  delete pcsRef.current[rPeerId];
                  setPeers((prev) => {
                    const next = { ...prev };
                    delete next[rPeerId];
                    return next;
                  });
                  break;
              }
            } catch {
              // ignore malformed message
            }
          }
        }
      };

      ws.onclose = () => {
        stompReadyRef.current = false;
        if (!closed) {
          setNetworkState("reconnecting");
          const delay = Math.min(8000, 1200 * Math.pow(1.5, reconnectAttemptRef.current++));
          reconnectTimer = window.setTimeout(connect, delay);
        }
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      sendSignal({ type: "leave" });
      try {
        wsRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, [admitted, createPeerConnection, currentUsername, deniedReason, isHost, mediaReady, room.roomCode]);

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    sendSignal({ type: "media-state", micOn: next, camOn, screenSharing, handRaised });
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    sendSignal({ type: "media-state", micOn, camOn: next, screenSharing, handRaised });
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      if (camTrack) {
        Object.values(pcsRef.current).forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) sender.replaceTrack(camTrack);
        });
      }
      setScreenSharing(false);
      sendSignal({ type: "media-state", micOn, camOn, screenSharing: false, handRaised });
      return;
    }

    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenStreamRef.current = display;
      const screenTrack = display.getVideoTracks()[0];
      Object.values(pcsRef.current).forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender) sender.replaceTrack(screenTrack);
      });
      screenTrack.onended = () => {
        setScreenSharing(false);
        const camTrack = localStreamRef.current?.getVideoTracks()[0];
        if (camTrack) {
          Object.values(pcsRef.current).forEach((pc) => {
            const sender = pc.getSenders().find((s) => s.track?.kind === "video");
            if (sender) sender.replaceTrack(camTrack);
          });
        }
        sendSignal({ type: "media-state", micOn, camOn, screenSharing: false, handRaised });
      };
      setScreenSharing(true);
      sendSignal({ type: "media-state", micOn, camOn, screenSharing: true, handRaised });
    } catch {
      // cancelled
    }
  };

  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    sendSignal({ type: "media-state", micOn, camOn, screenSharing, handRaised: next });
  };

  const sendReaction = (emoji: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setReactions((prev) => [...prev, { id, emoji, sender: currentUsername }]);
    window.setTimeout(() => setReactions((prev) => prev.filter((r) => r.id !== id)), 2600);
    sendSignal({ type: "reaction", emoji });
    setShowReactionPicker(false);
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg: ChatMessage = {
      id: `${Date.now()}`,
      sender: currentUsername,
      text: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setChatMessages((prev) => [...prev, msg]);
    sendSignal({ type: "chat", text: msg.text });
    setChatInput("");
  };

  const toggleRecording = () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    const stream = screenStreamRef.current || localStreamRef.current;
    if (!stream) return;
    recordedChunksRef.current = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${room.roomCode}-recording.webm`;
      a.click();
      URL.revokeObjectURL(url);
    };
    rec.start();
    recorderRef.current = rec;
    setRecording(true);
  };

  const handleEndForAll = async () => {
    const ended = await meetingApi.end(room.roomCode);
    onRoomUpdated?.(ended);
    onLeave();
  };

  const handleToggleLock = async () => {
    const updated = await meetingApi.toggleLock(room.roomCode);
    setRoom(updated);
    onRoomUpdated?.(updated);
  };

  const inviteLink = useMemo(
    () => `${window.location.origin}/#meeting/${room.roomCode}`,
    [room.roomCode],
  );

  const peerList = Object.values(peers);

  if (deniedReason) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center space-y-4">
        <h3 className="text-lg font-semibold text-zinc-100">{room.title}</h3>
        <p className="text-sm text-zinc-400">{deniedReason}</p>
        <DitherButton color="green" size="sm" onClick={onLeave}>
          Back to Meetings
        </DitherButton>
      </div>
    );
  }

  if (!admitted) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-100">Waiting Room · {room.title}</h3>
        <p className="text-xs font-mono text-zinc-400">
          Host <span className="text-zinc-200">{room.hostUsername}</span> will admit you shortly...
        </p>
        <button
          type="button"
          onClick={onLeave}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
        >
          Leave Waiting Room
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-mono text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            {room.roomCode}
          </span>
          <div>
            <div className="text-sm font-semibold text-zinc-100">{room.title}</div>
            {room.repositoryName && (
              <div className="text-[11px] font-mono text-zinc-400">Repo: {room.repositoryName}</div>
            )}
          </div>
          {room.locked && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[11px] text-amber-300">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-mono ${
              networkState === "good"
                ? "border-emerald-800/50 bg-emerald-950/30 text-emerald-300"
                : networkState === "fair"
                  ? "border-amber-800/50 bg-amber-950/30 text-amber-300"
                  : "border-red-800/50 bg-red-950/30 text-red-300"
            }`}
          >
            <Wifi className="h-3 w-3" />
            {networkState === "good" ? "HD" : networkState === "fair" ? "Fair" : "Reconnecting"}
          </span>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(inviteLink);
              setCopiedInvite(true);
              window.setTimeout(() => setCopiedInvite(false), 1800);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedInvite ? "Copied" : "Invite"}
          </button>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === "grid" ? "speaker" : "grid")}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {viewMode === "grid" ? "Speaker View" : "Grid View"}
          </button>

          {isHost && (
            <button
              type="button"
              onClick={handleToggleLock}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              {room.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {room.locked ? "Unlock" : "Lock"}
            </button>
          )}
        </div>
      </div>

      {/* Host Waiting Room Banner */}
      {isHost && waitingList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs">
          <span className="font-medium text-amber-200">
            Waiting Room ({waitingList.length}): {waitingList.map((w) => w.username).join(", ")}
          </span>
          <div className="flex flex-wrap gap-2">
            {waitingList.map((w) => (
              <div key={w.peerId} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2 py-1">
                <span className="text-zinc-200">{w.username}</span>
                <button
                  type="button"
                  onClick={() => {
                    sendSignal({ type: "admit", targetPeerId: w.peerId });
                    setWaitingList((prev) => prev.filter((x) => x.peerId !== w.peerId));
                  }}
                  className="text-emerald-400 hover:text-emerald-300"
                  title="Admit"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sendSignal({ type: "deny", targetPeerId: w.peerId });
                    setWaitingList((prev) => prev.filter((x) => x.peerId !== w.peerId));
                  }}
                  className="text-red-400 hover:text-red-300"
                  title="Deny"
                >
                  <UserX className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Stage + Optional Side Drawer */}
      <div className="relative flex min-h-[460px] bg-[#070709]">
        <div className="flex-1 p-4 overflow-y-auto">
          {viewMode === "speaker" && peerList.length > 0 ? (
            <div className="space-y-3">
              <VideoTile
                stream={peerList[0].stream}
                label={peerList[0].username}
                camOn={peerList[0].camOn}
                micOn={peerList[0].micOn}
                speaking={peerList[0].speaking}
                handRaised={peerList[0].handRaised}
                screenSharing={peerList[0].screenSharing}
                large
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <VideoTile
                  stream={screenSharing ? screenStreamRef.current || undefined : localStream || undefined}
                  label={currentUsername}
                  muted
                  isSelf
                  camOn={camOn}
                  micOn={micOn}
                  speaking={selfSpeaking}
                  handRaised={handRaised}
                  screenSharing={screenSharing}
                />
                {peerList.slice(1).map((p) => (
                  <VideoTile
                    key={p.peerId}
                    stream={p.stream}
                    label={p.username}
                    camOn={p.camOn}
                    micOn={p.micOn}
                    speaking={p.speaking}
                    handRaised={p.handRaised}
                    screenSharing={p.screenSharing}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                peerList.length === 0
                  ? "grid-cols-1 max-w-2xl mx-auto"
                  : peerList.length === 1
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              <VideoTile
                stream={screenSharing ? screenStreamRef.current || undefined : localStream || undefined}
                label={currentUsername}
                muted
                isSelf
                camOn={camOn}
                micOn={micOn}
                speaking={selfSpeaking}
                handRaised={handRaised}
                screenSharing={screenSharing}
                large={peerList.length === 0}
              />
              {peerList.map((p) => (
                <VideoTile
                  key={p.peerId}
                  stream={p.stream}
                  label={p.username}
                  camOn={p.camOn}
                  micOn={p.micOn}
                  speaking={p.speaking}
                  handRaised={p.handRaised}
                  screenSharing={p.screenSharing}
                />
              ))}
            </div>
          )}

          {/* Floating Reactions */}
          {reactions.length > 0 && (
            <div className="pointer-events-none fixed bottom-24 right-8 z-40 flex flex-col gap-1.5">
              {reactions.map((r) => (
                <div
                  key={r.id}
                  className="rounded-full border border-zinc-700 bg-zinc-900/90 px-3 py-1 text-sm shadow-lg"
                >
                  {r.emoji} <span className="text-[11px] text-zinc-400">{r.sender}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Side Drawer */}
        {sidePanel !== "none" && (
          <div className="w-80 border-l border-zinc-800 bg-zinc-900/95 flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                {sidePanel === "chat"
                  ? "Meeting Chat"
                  : sidePanel === "participants"
                    ? `Participants (${peerList.length + 1})`
                    : "Audio & Video Devices"}
              </span>
              <button type="button" onClick={() => setSidePanel("none")} className="text-zinc-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {sidePanel === "chat" && (
              <>
                <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
                  {chatMessages.length === 0 ? (
                    <p className="text-zinc-500">No messages yet.</p>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                        <div className="flex justify-between text-[11px] text-zinc-400">
                          <span className="font-semibold text-emerald-400">{m.sender}</span>
                          <span>{m.timestamp}</span>
                        </div>
                        <p className="mt-1 text-zinc-200">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={sendChat} className="flex gap-2 border-t border-zinc-800 p-3">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Message everyone..."
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </>
            )}

            {sidePanel === "participants" && (
              <div className="flex-1 space-y-2 overflow-y-auto p-3 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
                  <span className="font-medium text-zinc-100">
                    {currentUsername} (You){isHost ? " · Host" : ""}
                  </span>
                  <span className={micOn ? "text-emerald-400" : "text-red-400"}>
                    {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                  </span>
                </div>
                {peerList.map((p) => (
                  <div
                    key={p.peerId}
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2"
                  >
                    <span className="text-zinc-200">
                      {p.username} {p.handRaised ? "✋" : ""}
                    </span>
                    <div className="flex items-center gap-2">
                      {isHost && (
                        <>
                          <button
                            type="button"
                            onClick={() => sendSignal({ type: "host-mute", targetPeerId: p.peerId })}
                            className="text-[11px] text-amber-300 hover:underline"
                          >
                            Mute
                          </button>
                          <button
                            type="button"
                            onClick={() => sendSignal({ type: "host-kick", targetPeerId: p.peerId })}
                            className="text-[11px] text-red-400 hover:underline"
                          >
                            Remove
                          </button>
                        </>
                      )}
                      <span className={p.micOn ? "text-emerald-400" : "text-red-400"}>
                        {p.micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sidePanel === "devices" && (
              <div className="flex-1 space-y-4 p-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-zinc-400">Microphone</label>
                  <select
                    value={selectedAudioId}
                    onChange={(e) => {
                      setSelectedAudioId(e.target.value);
                      initMedia(e.target.value, selectedVideoId || undefined);
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-200"
                  >
                    <option value="">Default Microphone</option>
                    {audioDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Mic ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-zinc-400">Camera</label>
                  <select
                    value={selectedVideoId}
                    onChange={(e) => {
                      setSelectedVideoId(e.target.value);
                      initMedia(selectedAudioId || undefined, e.target.value);
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-200"
                  >
                    <option value="">Default Camera</option>
                    {videoDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-zinc-800 bg-zinc-900/80 px-4 py-3">
        <button
          type="button"
          onClick={toggleMic}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
            micOn ? "bg-zinc-800 text-zinc-100 hover:bg-zinc-700" : "bg-red-600 text-white"
          }`}
        >
          {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          {micOn ? "Mute" : "Unmute"}
        </button>

        <button
          type="button"
          onClick={toggleCam}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
            camOn ? "bg-zinc-800 text-zinc-100 hover:bg-zinc-700" : "bg-red-600 text-white"
          }`}
        >
          {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          {camOn ? "Stop Video" : "Start Video"}
        </button>

        <button
          type="button"
          onClick={toggleScreenShare}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
            screenSharing
              ? "bg-emerald-600 text-white"
              : "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
          }`}
        >
          <MonitorUp className="h-4 w-4" />
          {screenSharing ? "Stop Share" : "Share Screen"}
        </button>

        <button
          type="button"
          onClick={toggleHand}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${
            handRaised ? "bg-amber-500 text-black" : "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
          }`}
        >
          <Hand className="h-4 w-4" />
          Hand
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowReactionPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
          >
            <Smile className="h-4 w-4" /> React
          </button>
          {showReactionPicker && (
            <div className="absolute bottom-12 left-0 z-30 flex gap-1 rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 shadow-xl">
              {REACTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => sendReaction(e)}
                  className="rounded-lg px-2 py-1 text-base hover:bg-zinc-800"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleRecording}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ${
            recording ? "bg-red-600 text-white animate-pulse" : "bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
          }`}
        >
          <Radio className="h-4 w-4" />
          {recording ? "Stop Rec" : "Record"}
        </button>

        <button
          type="button"
          onClick={() => setSidePanel(sidePanel === "chat" ? "none" : "chat")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
        >
          <MessageSquare className="h-4 w-4" /> Chat
        </button>

        <button
          type="button"
          onClick={() => setSidePanel(sidePanel === "participants" ? "none" : "participants")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
        >
          <Users className="h-4 w-4" /> {peerList.length + 1}
        </button>

        <button
          type="button"
          onClick={() => setSidePanel(sidePanel === "devices" ? "none" : "devices")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
          title="Audio & Video Devices"
        >
          <Settings className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/90 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-500"
        >
          <PhoneOff className="h-4 w-4" /> Leave
        </button>

        {isHost && (
          <DitherButton size="sm" color="red" fill="hatched" onClick={handleEndForAll}>
            End for All
          </DitherButton>
        )}
      </div>
    </div>
  );
}
