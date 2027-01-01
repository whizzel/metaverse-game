import type { Plan } from "../plan.ts";
import { height } from "./ground.ts";
import { LANDMARKS } from "./landmarks.ts";
import { clear, free, route, step } from "./walking.ts";

export * from "./map.ts";
export * from "./ground.ts";
export * from "./obstacles.ts";
export * from "./trees.ts";
export * from "./walking.ts";
export * from "./landmarks.ts";

/** The campus as one place to be in. Everything else imports it from here. */

export const campus: Plan = { start: LANDMARKS[0], seats: [], landmarks: LANDMARKS, room: 150, walk: 3.6, run: 8, sight: 90, height, free, clear, step, route };
