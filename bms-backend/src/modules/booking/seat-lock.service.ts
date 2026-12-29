import redis from "../../config/redis";

const ttl = 300;
const lockKey = (showId: string, seatId: string) => `seat-lock:${showId}:${seatId}`;

/** Acquire every requested seat or roll back locks acquired in this attempt. */
export async function holdSeats(showId: string, seatIds: string[], userId: string) {
  if (!seatIds.length || new Set(seatIds).size !== seatIds.length) throw new Error("Select unique seats");
  const acquired: string[] = [];
  for (const seatId of seatIds) {
    const key = lockKey(showId, seatId);
    const result = await redis.set(key, userId, "EX", ttl, "NX");
    if (result !== "OK") {
      if (acquired.length) {
        const pipeline = redis.pipeline();
        for (const heldKey of acquired) pipeline.eval(
          "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
          1, heldKey, userId
        );
        await pipeline.exec();
      }
      throw new Error(`Seat ${seatId} is currently held by another customer`);
    }
    acquired.push(key);
  }
  return { expiresInSeconds: ttl, seats: seatIds };
}

/** Release only locks owned by this user; never delete another customer's hold. */
export async function releaseSeatHolds(showId: string, seatIds: string[], userId: string) {
  const pipeline = redis.pipeline();
  for (const seatId of seatIds) pipeline.eval(
    "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
    1, lockKey(showId, seatId), userId
  );
  return pipeline.exec();
}
