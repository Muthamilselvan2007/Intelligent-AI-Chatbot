const { HttpsError } = require('firebase-functions/v2/https');

const MINUTE_WINDOW_MS = 60 * 1000;
const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_REQUESTS_PER_DAY = 250;

/**
 * Enforces per-user sliding/fixed window rate limits in Firestore.
 * The rateLimits collection is locked down in firestore.rules and only writable by Admin SDK.
 */
async function checkAndConsumeRateLimit(db, uid, nowMs = Date.now()) {
  const limitRef = db.collection('rateLimits').doc(uid);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(limitRef);
    const data = snap.exists ? snap.data() : {};

    const minuteExpired = !data.minuteWindowStart || nowMs - data.minuteWindowStart >= MINUTE_WINDOW_MS;
    const dayExpired = !data.dayWindowStart || nowMs - data.dayWindowStart >= DAY_WINDOW_MS;

    const minuteWindowStart = minuteExpired ? nowMs : data.minuteWindowStart;
    const minuteCount = minuteExpired ? 0 : (data.minuteCount || 0);

    const dayWindowStart = dayExpired ? nowMs : data.dayWindowStart;
    const dayCount = dayExpired ? 0 : (data.dayCount || 0);

    if (minuteCount >= MAX_REQUESTS_PER_MINUTE) {
      const waitSec = Math.max(1, Math.ceil((MINUTE_WINDOW_MS - (nowMs - minuteWindowStart)) / 1000));
      throw new HttpsError(
        'resource-exhausted',
        `Rate limit reached (${MAX_REQUESTS_PER_MINUTE} messages/minute). Please wait ${waitSec}s before trying again.`
      );
    }

    if (dayCount >= MAX_REQUESTS_PER_DAY) {
      throw new HttpsError(
        'resource-exhausted',
        `Daily message limit reached (${MAX_REQUESTS_PER_DAY} messages/day). Please try again tomorrow.`
      );
    }

    tx.set(
      limitRef,
      {
        minuteWindowStart,
        minuteCount: minuteCount + 1,
        dayWindowStart,
        dayCount: dayCount + 1,
        updatedAt: nowMs,
      },
      { merge: true }
    );
  });
}

module.exports = {
  MAX_REQUESTS_PER_MINUTE,
  MAX_REQUESTS_PER_DAY,
  checkAndConsumeRateLimit,
};
