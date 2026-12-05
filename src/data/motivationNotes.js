// Short notes for the daily brief, one per person per day. They rotate by
// date, so everyone sees a new one each morning and the same one all day.
// The brief is on a shared screen in the living room: keep these warm and
// general, nothing personal or private. Keys match familyMembers ids.
export const motivationNotes = {
  blessing: [
    'One focused hour beats a scattered day.',
    'Progress, not perfection.',
    "You've handled hard days before. You've got this one too.",
    'Do the hardest task first, then celebrate.',
    'Small steps today build the big goals.',
    "Take a breath. You're further along than you think.",
    'Show up, do the work, trust the process.',
    'Make time for one thing that makes you smile today.',
    'The effort you put in today pays off tomorrow.',
    'Finish one thing completely before starting the next.',
    'Be proud of how far you have come.',
    'A short break can make the work better.',
    'Keep going. It all adds up.',
    'Lead with kindness today.',
  ],
  // Gentle nudges toward healthy habits: water, movement, food, rest.
  pearl: [
    'Start the day with a full glass of water.',
    'A short walk counts. Ten minutes outside is a win.',
    'Fuel up with a good breakfast today.',
    'Stretch for five minutes. Your body will thank you.',
    'Keep a water bottle close and refill it twice today.',
    'Add something colorful to your plate today.',
    'Wind down early tonight. Good sleep makes everything easier.',
    'Take a screen break and get some fresh air.',
    'Every healthy choice adds up. Keep going!',
    'Dance to one favorite song today.',
    'Pack a healthy snack for later.',
    'Rest is part of the plan too.',
    'Take the stairs or the long way around.',
    "Small steps every day. You're doing great.",
  ],
}

const FALLBACK = [
  'Make today a good one.',
  'Small steps every day.',
  'Be kind to yourself today.',
]

/** The note for `memberId` on `dateStr` (YYYY-MM-DD). Same all day, new each day. */
export function noteFor(memberId, dateStr) {
  const list = motivationNotes[memberId] || FALLBACK
  const [y, m, d] = dateStr.split('-').map(Number)
  // Whole days since the epoch, counted in UTC so DST shifts don't skip one.
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86400000)
  // Offset each person so two lists of the same length don't move in lockstep.
  const offset = [...memberId].reduce((s, c) => s + c.charCodeAt(0), 0)
  return list[(day + offset) % list.length]
}
