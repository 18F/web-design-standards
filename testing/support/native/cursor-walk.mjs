// Screen reader cursor walks. A test moves the reader's own cursor step by
// step to reach what Tab never does: a list, a heading, a table cell or text
// in a sentence.

// Moves the screen reader cursor from where it is until `read(steps)`, a
// reading of the steps so far, reports `reached`, or `limit` steps pass, and
// returns that reading along with the `steps` themselves. Each step keeps
// the speech of the one cursor action that produced it, so a reading can
// name the step that reached its target. When `awaits(steps)` is true, the
// cursor enters the group it stopped on, at most `interactions` times: once
// by default, as VoiceOver presents a list or a landmark as a group to
// enter, or every time with Infinity. A walk that enters no group leaves
// `awaits` out.
export async function readUntil(
  reader,
  read,
  { limit, awaits = () => false, interactions = 1 },
) {
  await reader.beginBrowse();
  const steps = [];
  let entered = 0;
  for (let step = 0; step < limit; step += 1) {
    steps.push(await reader.next());
    if (entered < interactions && awaits(steps)) {
      entered += 1;
      steps.push(await reader.interact());
    }
    const reading = read(steps);
    if (reading.reached) return { ...reading, steps };
  }
  return { ...read(steps), steps };
}
