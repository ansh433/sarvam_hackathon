import { drawBust, type Look, type Mood } from "../../art/bust.ts";
import { PLAYER_LOOKS } from "../../art/characters.ts";
import { FOOD_ART } from "../../art/food.ts";
import type { FoodId } from "../../games/dhaba-rush/dhaba-rush.types.ts";
import type { PlayerFace } from "../../protocol/faces.ts";

type DrawingProps = { viewBox: string; art: string; className?: string; fit?: "meet" | "slice" };

/** The art is our own code, never player input, so inserting it as markup is safe. */
export function Drawing({ viewBox, art, className, fit = "meet" }: DrawingProps) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio={`xMidYMid ${fit}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: art }}
    />
  );
}

export const Scene = ({ art }: { art: string }) => (
  <Drawing className="scene-art" viewBox="0 0 400 240" art={art} fit="slice" />
);

type BustProps = { look: Look; mood?: Mood; isTalking?: boolean };

export const Bust = ({ look, mood = "happy", isTalking = false }: BustProps) => (
  <Drawing className={`bust ${isTalking ? "talking" : ""}`} viewBox="0 0 120 132" art={drawBust(look, mood)} />
);

export const Avatar = ({ face, mood }: { face: PlayerFace; mood?: Mood }) => (
  <span className="avatar">
    <Bust look={PLAYER_LOOKS[face]} mood={mood} />
  </span>
);

export const Food = ({ food }: { food: FoodId }) => <Drawing className="food" viewBox="0 0 64 64" art={FOOD_ART[food]} />;
