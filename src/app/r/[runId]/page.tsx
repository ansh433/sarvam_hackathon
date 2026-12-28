import type { Metadata } from "next";
import { describeDareLink } from "../../../modules/sharing/link-previews.ts";

export { App as default } from "../../../client/App.tsx";

export async function generateMetadata({ params }: { params: Promise<{ runId: string }> }): Promise<Metadata> {
  return describeDareLink(await params);
}
