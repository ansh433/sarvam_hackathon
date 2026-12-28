import type { Metadata } from "next";
import { describeRoomLink } from "../../../modules/sharing/link-previews.ts";

export { App as default } from "../../../client/App.tsx";

export async function generateMetadata({ params }: { params: Promise<{ roomCode: string }> }): Promise<Metadata> {
  return describeRoomLink((await params).roomCode);
}
