// index.js — רישום סוגי הפעילויות. סוג חדש = קובץ חדש + שורה כאן + בדיקה ב-validate.js.
// כל סוג מגדיר: init(item) → מצב התחלתי (נשמר), render(root, item, state, api), kindLabel.
// api: wrong(hint) · solved() · progress() · changed()
import mc from './mc.js';
import fill from './fill.js';
import sort from './sort.js';
import tf from './tf.js';
import match from './match.js';
import order from './order.js';
import steps from './steps.js';
import ops from './ops.js';
import build from './build.js';
import pickpic from './pickpic.js';
import detective from './detective.js';

export const ACTIVITIES = { mc: mc, fill: fill, sort: sort, tf: tf, match: match, order: order, steps: steps, ops: ops, build: build, pickpic: pickpic, detective: detective };
export function activity(type) { return ACTIVITIES[type] || null; }

/** תוצאה לפי מצב הפעילות: עצמאית / אחרי רמז / אחרי חשיפת התשובה */
export function outcomeOf(state) {
  if (!state) return 'after-hint';
  if (state.revealed) return 'after-reveal';
  return state.wrongs > 0 ? 'after-hint' : 'independent';
}
