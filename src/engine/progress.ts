export function computeStreak(dateKeys: readonly string[], todayKey: string): number {
  // Remove duplicates and sort
  const uniqueKeys = [...new Set(dateKeys)].sort()

  // Helper: convert YYYY-MM-DD to a UTC day number since epoch
  // This avoids DST issues by using Date.UTC at noon
  function dayNumber(key: string): number {
    const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
    return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
  }

  const todayNum = dayNumber(todayKey)
  const uniqueNums = new Set(uniqueKeys.map(dayNumber))

  // If today exists, streak starts from today going backwards
  // If today doesn't exist but yesterday does, streak starts from yesterday
  // Otherwise streak is 0
  let startNum = todayNum
  if (!uniqueNums.has(todayNum)) {
    startNum = todayNum - 1 // yesterday
    if (!uniqueNums.has(startNum)) {
      return 0
    }
  }

  // Walk backwards from startNum counting consecutive days
  let streak = 0
  let current = startNum
  while (uniqueNums.has(current)) {
    streak++
    current--
  }

  return streak
}