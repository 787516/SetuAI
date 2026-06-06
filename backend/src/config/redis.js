const redis = require("redis");

let redisClient = null;

const connectRedis = async () => {
  try {
    const host = process.env.REDIS_HOST || "localhost";
    const port = process.env.REDIS_PORT || 6379;

    redisClient = redis.createClient({
      host,
      port,
      legacyMode: true, // Required for compatibility with BullMQ
    });

    redisClient.on("error", (err) => {
      console.error("Redis error:", err);
    });

    redisClient.on("connect", () => {
      console.log("Redis connected successfully");
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error("Redis connection failed:", error.message);
    process.exit(1);
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    throw new Error("Redis client not initialized. Call connectRedis first.");
  }
  return redisClient;
};

module.exports = { connectRedis, getRedisClient };
