import { useState } from "react";
import { deleteRecording, getRecordingUrl, uploadRecording } from "../client/api.ts";
import { Button } from "./Button.tsx";

/** Off until the player turns it on, and it can be taken back. */
export function ShareMyRecording({ runId, recording }: { runId: string; recording: Blob }) {
  const [status, setStatus] = useState<"private" | "saving" | "shared" | "failed">("private");
  const [playbackUrl] = useState(() => URL.createObjectURL(recording));

  async function setShared(shouldShare: boolean) {
    setStatus("saving");
    try {
      await (shouldShare ? uploadRecording(runId, recording) : deleteRecording(runId));
      setStatus(shouldShare ? "shared" : "private");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <section className="recording">
      <h3>Your longest talk</h3>
      {/* biome-ignore lint/a11y/useMediaCaption: a player's own talk, which nobody has captioned */}
      <audio controls src={playbackUrl} />
      <Button look="white" disabled={status === "saving"} onClick={() => setShared(status !== "shared")}>
        {status === "shared" ? "Stop sharing it" : status === "saving" ? "One second" : "Let friends hear it"}
        <small>
          {status === "shared"
            ? "Friends you dare can hear it after they've had their own go."
            : status === "failed"
              ? "That didn't work. Tap to try again."
              : "We don't keep it unless you say so."}
        </small>
      </Button>
    </section>
  );
}

export const RivalRecording = ({ runId, name }: { runId: string; name: string }) => (
  <section className="recording">
    <h3>Hear how {name} did it</h3>
    {/* biome-ignore lint/a11y/useMediaCaption: a player's own talk, which nobody has captioned */}
    <audio controls preload="none" src={getRecordingUrl(runId)} />
  </section>
);
