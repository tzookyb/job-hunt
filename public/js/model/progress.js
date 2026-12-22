// How far along a company's process is.
import { stepLabel } from './stages.js';

export function progress(c) {
  const done = c.steps.filter(s => s.done), todo = c.steps.find(s => !s.done);
  return {
    done: done.length,
    total: c.steps.length,
    next: todo ? stepLabel(todo) : null,
    last: done.length ? stepLabel(done.at(-1)) : null,   // the latest completed stage
  };
}

// "Rejected after Phone interview": a closed company names the last stage it completed, not the one it didn't reach.
export const closedText = (label, lastName) => lastName ? `${label} after ${lastName}` : label;
