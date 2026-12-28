import Link from "next/link";
import { RUKO_SCENE } from "../design/art/stage.ts";
import { Scene } from "../design/Drawing.tsx";

export default function NotFoundPage() {
  return (
    <main className="screen join">
      <div className="lost-page-art">
        <Scene art={RUKO_SCENE} />
      </div>
      <h1>You took a wrong turn</h1>
      <p className="lead">This page isn't on our street.</p>
      <Link className="button gold" href="/">
        See the games
      </Link>
    </main>
  );
}
