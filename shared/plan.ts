export type Spot = { x: number; z: number };
export type Pose = Spot & { /** facing, 0 looks at +z */ r: number };
export type Landmark = Pose & { name: string; /** the middle of the thing itself, where its label hangs */ at: Spot; /** a door you can walk through */ door?: "cafe" };

/** A place people can be in. The browser and the server share it, so they agree on every wall. Metres. */
export type Plan = {
  start: Pose;
  seats: (Pose & { out: Spot })[];
  landmarks: Landmark[];
  /** how many people fit */
  room: number;
  walk: number;
  run: number;
  /** how far away you still see others move smoothly */
  sight: number;
  height(x: number, z: number): number;
  /** Is there room for a body of radius `r` here? */
  free(x: number, z: number, r?: number): boolean;
  /** Can a body go straight from a to b? */
  clear(a: Spot, b: Spot, r?: number): boolean;
  /** Walks from a spot by dx, dz and slides along whatever is in the way. */
  step(from: Spot, dx: number, dz: number): Spot;
  /** The way to a spot. If you can't stand there, it ends as close as possible. */
  route(from: Spot, to: Spot): Spot[];
};

export const BODY = 0.25; // radius of a person
export const HEAR = 4; // how far a voice carries

/** Always the same "random" numbers for the same seed. */
export function dice(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
