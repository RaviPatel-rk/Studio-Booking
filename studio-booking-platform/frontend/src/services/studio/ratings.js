/**
 * Studio ratings and the "Top rated" badge.
 *
 * The badge rule is real: a studio is Top rated once its average review score
 * is at or above TOP_RATED_MIN across at least TOP_RATED_MIN_REVIEWS reviews.
 * The minimum-reviews gate is the point of it, so one lone five-star rating
 * does not earn the badge.
 *
 * The *numbers* are a placeholder, because studio-service has no reviews yet
 * (see StudioSummary.java: "Rating ... not here yet"). `getStudioRating` reads
 * real fields when the backend grows them and falls back to a deterministic
 * stand-in until then. So the day the API returns `averageRating` and
 * `reviewCount`, every star and every badge on the site switches to real data
 * with no other change. Nothing here invents review text or reviewer names.
 */

export const TOP_RATED_MIN = 4.0;
export const TOP_RATED_MIN_REVIEWS = 5;

/**
 * A studio's rating as { average, count, isEstimate }.
 * `isEstimate` is true while the figures are the stand-in rather than real
 * review data, so a caller can choose to hide or mark them.
 */
export function getStudioRating(studio) {
  if (!studio) return { average: 0, count: 0, isEstimate: false };

  // Real data, the moment the backend sends it. These field names are the
  // contract to implement server side; nothing else needs to change here.
  const realAvg = studio.averageRating ?? studio.rating;
  const realCount = studio.reviewCount ?? studio.ratingsCount;
  if (Number.isFinite(Number(realAvg)) && Number.isFinite(Number(realCount))) {
    return { average: Number(realAvg), count: Number(realCount), isEstimate: false };
  }

  return { ...estimate(studio), isEstimate: true };
}

export function isTopRated(rating) {
  return rating.count >= TOP_RATED_MIN_REVIEWS && rating.average >= TOP_RATED_MIN;
}

/**
 * Deterministic stand-in keyed off the studio's identity, so a given studio
 * always shows the same figures (no flicker between renders or pages) and the
 * spread is wide enough that some studios clear the badge and some do not,
 * which is what makes the badge worth showing in the demo. Not random, not
 * persisted, and replaced wholesale the moment real reviews exist.
 */
function estimate(studio) {
  const seed = hash(String(studio.slug || studio.id || studio.name || ''));
  // Unsigned shifts: `seed` is a full 32-bit value, and a signed `>>` on
  // anything above 2^31 goes negative, which earlier produced "-62 reviews".
  const a = seed >>> 8;
  const b = seed >>> 16;
  // 3.2 to 4.9 in tenths: a believable range where roughly half clear 4.0.
  const average = Math.round((3.2 + (seed % 18) / 10) * 10) / 10;
  // A studio new enough to sit below the reviews gate reads as "no badge yet"
  // rather than as a bad studio: a third of them land under the gate.
  const count = a % 3 === 0 ? b % 5 : 6 + (b % 180);
  return { average, count };
}

/** FNV-1a: small, stable, good enough to spread ids across the range. */
function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
