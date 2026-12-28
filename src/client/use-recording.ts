import { useEffect, useRef, useState } from "react";
import { measureLevel } from "../games/speech.ts";
import { type Listening, type SpokenRun, startListening } from "./microphone.ts";

type RecordingInput = {
  canMove: boolean;
  onSpeak: (run: SpokenRun) => void;
  /** Checked on every sound the microphone hears. */
  isOver: (levels: number[]) => boolean;
};

/** Listens from the start of the step until the run ends, then hands the recording over once. */
export function useRecording({ canMove, onSpeak, isOver }: RecordingInput) {
  const [levels, setLevels] = useState<number[]>([]);
  const [isMicrophoneBlocked, setIsMicrophoneBlocked] = useState(false);
  const latestRef = useRef({ onSpeak, isOver });
  latestRef.current = { onSpeak, isOver };
  const endRef = useRef(() => {});
  const discardRef = useRef(() => {});

  useEffect(() => {
    if (!canMove) return;
    let listening: Listening | null = null;
    let hasEnded = false;
    const heard: number[] = [];

    endRef.current = async () => {
      if (hasEnded || !listening) return;
      hasEnded = true;
      latestRef.current.onSpeak(await listening.stop());
    };
    discardRef.current = () => {
      if (!hasEnded) void listening?.stop();
      hasEnded = true;
    };
    startListening((frame) => {
      if (hasEnded) return;
      heard.push(measureLevel(frame));
      setLevels([...heard]);
      if (latestRef.current.isOver(heard)) endRef.current();
    }).then(
      (started) => {
        listening = started;
        if (hasEnded) void started.stop();
      },
      () => setIsMicrophoneBlocked(true),
    );
    return () => discardRef.current();
  }, [canMove]);

  return {
    levels,
    isMicrophoneBlocked,
    /** Hands over what was said so far. */
    finish: () => endRef.current(),
    /** Stops listening and hands over nothing. */
    discard: () => discardRef.current(),
  };
}
