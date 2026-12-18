export const DAY = 86400000;

const cache = new Map();
function format(tz) {
  if (!cache.has(tz)) cache.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  return cache.get(tz);
}
export function validTz(tz) {
  try { format(tz); return true; } catch { return false; }
}

/** The wall clock in tz, expressed as if it were UTC. */
function wall(ts, tz) {
  const p = {};
  for (const { type, value } of format(tz).formatToParts(ts)) p[type] = +value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}
export const localDay = (ts, tz) => new Date(wall(ts, tz)).toISOString().slice(0, 10);

/** The next moment a tap is needed. After a tap that is tomorrow's check-in time. */
export function nextDue(user, now, tapped) {
  if (user.checkin == null) return null;
  const at = add => {
    const target = Date.parse(localDay(now, user.tz)) + add * DAY + user.checkin * 60000;
    let ts = target;
    for (let i = 0; i < 2; i++) ts += target - wall(ts, user.tz); // twice, for clock changes
    return ts;
  };
  if (tapped) return at(1);
  let add = 0;
  while (at(add) <= now + 2 * 3600000) add++; // a new deadline is never sprung on someone
  return at(add);
}

export function liveStreak(user, now) {
  return user.last_day && user.last_day >= localDay(now - DAY, user.tz) ? user.streak : 0;
}
