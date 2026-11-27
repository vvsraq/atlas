import { shiftDate, startOfWeek } from '../core/store.js';

const paths = {
  home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  dumbbell:'<path d="M2 10v4m20-4v4M5 6h3v12H5zm11 0h3v12h-3zM8 12h8M2 12h3m14 0h3"/>',
  bowl:'<path d="M3 11h18c-1 7-4 9-9 9s-8-2-9-9zM8 8 6 6m6 2V4m4 4 2-2"/>',
  chart:'<rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>',
  sparkles:'<path d="M11 3c0 5-3 8-8 9 5 1 8 4 8 9 1-5 4-8 9-9-5-1-8-4-9-9zm7 0v5m-2.5-2.5h5"/>',
  bell:'<path d="M5 17h14c-2-1-2-3-2-7a5 5 0 0 0-10 0c0 4 0 6-2 7zm5 3c1 2 3 2 4 0M12 4V2"/>',
  gear:'<path d="m10 2 4 0 .5 3 2 .9 2.5-1.5 2.6 2.7-1.5 2.5.9 2 3 .4v4l-3 .5-.9 2 1.5 2.5-2.6 2.6-2.5-1.5-2 .9-.5 3h-4l-.5-3-2-.9-2.5 1.5-2.6-2.6 1.5-2.5-.9-2-3-.5v-4l3-.4.9-2-1.5-2.5L5 4.4 7.5 6l2-.9z" transform="translate(2 1) scale(.8)"/><circle cx="11.6" cy="12.2" r="3"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>', 'chevron-left':'<path d="m15 5-7 7 7 7"/>',
  play:'<path d="m7 4 14 8-14 8z" fill="currentColor"/>',
  steps:'<path d="M6 13c-2 0-3-2-3-4V6a3 3 0 0 1 6 0v4c0 2-1 3-3 3zm0 3c-2 0-2 1-2 2a2 2 0 0 0 4 0c0-1 0-2-2-2zm12-3c2 0 3-2 3-4V6a3 3 0 0 0-6 0v4c0 2 1 3 3 3zm0 3c2 0 2 1 2 2a2 2 0 0 1-4 0c0-1 0-2 2-2z"/>',
  flame:'<path d="M12 2c2 3 4 5 4 8 1 0 2-1 2-3 8 10 0 15-6 15-7 0-10-7-6-12 0 3 2 4 3 4-1-5 1-9 3-12zm0 13c-4 3-3 7 0 7"/>',
  biceps:'<path d="M4 19c0-4 2-8 4-12l2-3c1-2 7 0 6 2l-1 2-3-1-2 5c5-4 10-2 11 2 2 5-4 8-9 8H6c-1 0-2-1-2-3z"/>',
  droplet:'<path d="M12 2c-3 5-7 9-7 13a7 7 0 0 0 14 0c0-4-4-8-7-13zm1 17c2-1 3-2 3-4"/>',
  bed:'<path d="M2 19V9m20 10V9M2 16h20M5 9V6h14v3M4 9h16v7M7 12h3m4 0h3"/>',
  walk:'<circle cx="14" cy="4" r="2" fill="currentColor"/><path d="m9 22 3-6 2-7m-7 5 2-4 4-2 4 4 3 1m-8 2 5 6"/>',
  'check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  'dashed-circle':'<circle cx="12" cy="12" r="9" stroke-dasharray="5 4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h2"/>',
  target:'<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="m11 13 9-9m-4 4V3m4 1h3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
  utensils:'<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18m11-18v18m0-8c-4 0-4-8 0-10"/>',
  shoe:'<path d="M4 16 3 9l4-4 5 6 6 2c4 1 4 3 3 6H8zM4 15l6 2 11 0m-9-6-2 2m5-1-2 2"/>',
  'trending-up':'<path d="m3 18 7-7 4 4 7-9m-6 0h6v6"/>',
  pencil:'<path d="m3 17 13-13 4 4L7 21H3zm10-10 4 4"/>',
  camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3"/><path d="m8 6 2-3h4l2 3"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-7 8-7s8 2 8 7z"/>',
  sliders:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="#09090b"/><circle cx="16" cy="12" r="2" fill="#09090b"/><circle cx="9" cy="18" r="2" fill="#09090b"/>',
  watch:'<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6V2h6v4m-6 12v4h6v-4"/>',
  shield:'<path d="M12 2c3 2 6 3 9 3v6c0 5-3 8-9 11-6-3-9-6-9-11V5c3 0 6-1 9-3zm-4 10 3 3 5-6"/>',
  moon:'<path d="M21 14A9 9 0 1 1 10 3a8 8 0 0 0 11 11z"/>',
  chat:'<path d="M21 11c0 5-5 8-10 8H8l-5 2 2-5a7 7 0 0 1-2-5c0-4 4-8 9-8s9 4 9 8z"/>',
  plus:'<path d="M12 3v18M3 12h18"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M6 11v2a6 6 0 0 0 12 0v-2m-6 8v3m-3 0h6"/>',
  send:'<path d="m3 10 18-7-7 18-3-8z" fill="currentColor"/>',
  paperclip:'<path d="m9 13 6-6a2 2 0 0 1 3 3l-8 8a4 4 0 0 1-6-6l8-8"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 13h2m2 0h2m2 0h2m2 0h2m-12 3h10"/>',
  wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.1"/>',
  signal:'<path d="M4 19v-4m5 4v-7m5 7V8m5 11V4" stroke-width="3"/>',
};
const aliases = {'chevron-right':'chevron', bars:'chart', footprints:'steps', apple:'bowl', settings:'gear'};
export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
export const formatNumber = value => value == null ? '—' : new Intl.NumberFormat('en-US',{ maximumFractionDigits: 2 }).format(value);
export const localDate = value => new Date(value + 'T12:00:00');
export function icon(name, size=20) {
  const fill = ['home','sparkles','user','bowl'].includes(name) ? 'active' : 'none';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" data-fill="${fill}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[aliases[name] ?? name] ?? paths.info}</svg>`;
}
export function ring(value, max, size=42, stroke=4, body='') {
  const portion = max > 0 ? Math.max(0, Math.min(1, value / max || 0)) : 0;
  const center = size / 2;
  const radius = (size-stroke)/2;
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke-width="${stroke}" aria-hidden="true">
    <circle class="ring-track" cx="${center}" cy="${center}" r="${radius}"/>
    ${portion > 0 ? `<circle class="ring-fill" cx="${center}" cy="${center}" r="${radius}" pathLength="100" stroke-dasharray="${portion * 100} 100"/>` : ''}
    </svg>${body ? `<span class="ring-content">${body}</span>` : ''}</span>`;
}
export function week(date) {
  const start = startOfWeek(date);
  return `<div class="week-picker" aria-label="Select day">${Array.from({length: 7}, (_, index) => {
    const key = shiftDate(start, index);
    const day = localDate(key);
    return `<button data-action="select-day" data-date="${key}" aria-pressed="${key === date}" aria-label="${day.toLocaleDateString('en-US',{dateStyle:'full'})}"><span>${day.toLocaleDateString('en-US',{weekday:'short'})}</span><strong>${day.getDate()}</strong></button>`;
  }).join('')}</div>`;
}
export const card = (body, classes='') => `<section class="card ${esc(classes)}">${body}</section>`;
