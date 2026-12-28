'use strict';
/* Staff-U-Lator — local-first workforce management.
   Data lives in localStorage on this device. Export backups from Settings. */

/* ===================== helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => iso(new Date());
const nowHHMM = () => pad(new Date().getHours()) + ':' + pad(new Date().getMinutes());
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—';
const fmtLong = s => s ? parseISO(s).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '—';
const dow = s => parseISO(s).getDay();
const startOfWeek = (s, ws) => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() - (ws || 0) + 7) % 7)); return iso(d); };
const toMin = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
const spanMin = (a, b) => { let m = toMin(b) - toMin(a); if (m < 0) m += 1440; return m; };
const hrsOf = (a, b) => spanMin(a, b) / 60;
const money = n => '$' + (Number(n) || 0).toFixed(2);
const num = n => (Number(n) || 0).toFixed(2);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const initials = u => (((u && u.firstName) || '?')[0] + ((u && u.lastName) || '')[0]).toUpperCase();
const fullName = u => u ? (((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email) : 'Unknown';
const timeAgo = ts => { ... };
/* 12-hour display, 24-hour storage */
function fmtTime(t) {
  const parts = String(t || '').split(':');
  const h0 = Number(parts[0]), m = Number(parts[1]);
  if (isNaN(h0)) return t || '—';
  if (settings().timeFormat === '24') return pad(h0) + ':' + pad(m || 0);
  const h = h0 % 12 || 12;
  return h + ':' + pad(m || 0) + ' ' + (h0 < 12 ? 'AM' : 'PM');
}
const safeUrl = v => {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(s)) return s;
  if (/^\.?\/?[\w.-]+\.(png|jpe?g|webp|svg|gif)$/i.test(s)) return s;
  return '';
};
