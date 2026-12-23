// Railway puts the service to sleep only when it sends no traffic, database queries included.
// Between 23:00 and 06:00 Taiwan time the schedule check pauses so the site can sleep.
// The check also runs once at every start, so posts due overnight go out when the site next wakes.
const QUIET_START_HOUR = 23
const QUIET_END_HOUR = 6
const TAIPEI_UTC_OFFSET = 8

export function isQuietHours(now: Date): boolean {
  const hour = (now.getUTCHours() + TAIPEI_UTC_OFFSET) % 24
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR
}
