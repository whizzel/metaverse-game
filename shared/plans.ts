import { campus } from "./campus.ts";
import { cafe } from "./room.ts";

export const PLANS = { campus, cafe };
export type PlaceName = keyof typeof PLANS;
