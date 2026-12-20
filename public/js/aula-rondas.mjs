export const difficulty = ["Inicial", "Intermedio", "Avanzado"];
const roundSize = 3;

export function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function roundLevel(questions, completed) {
  for (const level of [0, 1]) {
    const atLevel = questions.filter((question) => question[5] === level);
    const needed = Math.min(roundSize, atLevel.length);
    if (atLevel.filter(([id]) => completed.has(id)).length < needed) return level;
  }
  // Después del nivel avanzado, ofrece también las preguntas que quedaron pendientes.
  if (questions.some(q=>q[5]===2&&!completed.has(q[0]))) return 2;
  return questions.find(q=>!completed.has(q[0]))?.[5] ?? 2;
}

export function nextRound(questions, completed, recent) {
  const level = roundLevel(questions, completed);
  const positions = new Map(recent.map((id, index) => [id, index]));
  const candidates = shuffle(questions.filter((question) => question[5] === level));
  // Unseen exercises come first, then the least recently assigned ones.
  // At the same priority, prefer an exercise that still earns credit.
  const seenAt = ([id]) => positions.get(id) ?? -1;
  candidates.sort((a, b) => seenAt(a) - seenAt(b)
    || Number(completed.has(a[0])) - Number(completed.has(b[0])));
  const unseen = candidates.filter(([id]) => !positions.has(id));
  const round = (unseen.length ? unseen : candidates).slice(0, roundSize);
  if (!unseen.length && round.length > 1) {
    const lastFirst = recent.filter((id) => candidates.some(item => item[0] === id)).at(-round.length);
    if (round[0][0] === lastFirst) round.push(round.shift());
  }
  const assigned = new Set(round.map(([id]) => id));
  const known = new Set(questions.map(([id]) => id));
  const history = recent.filter((id) => known.has(id) && !assigned.has(id));
  return { round, history: [...history, ...assigned], review: !unseen.length };
}
