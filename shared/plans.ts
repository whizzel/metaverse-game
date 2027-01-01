import { cafe } from "./cafe.ts";
import { campus } from "./campus/index.ts";

export const PLANS = { campus, cafe };
export type PlaceName = keyof typeof PLANS;
