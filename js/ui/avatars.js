// דמויות לבחירה. המזהים a1–a6 נשמרים כמו קודם, כך שפרופילים קיימים ממשיכים לעבוד.
import { h, img } from './dom.js';

export const AVATARS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'];

export function avatarId(id) { return AVATARS.indexOf(id) >= 0 ? id : 'a1'; }

export function avatarSrc(id) { return 'art/avatars/' + avatarId(id) + '.png'; }

// דמות בגוף מלא
export function avatarImg(id, cls) { return img(avatarSrc(id), '', cls); }

// חיתוך פנים עגול ב-CSS בלבד (לשורת ה-HUD); אותו קובץ, בלי עיוות
export function avatarFace(id, cls) {
  return h('span', { class: 'av-face' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, img(avatarSrc(id), ''));
}
