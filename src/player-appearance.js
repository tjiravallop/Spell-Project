export const PLAYER_STYLES = Object.freeze({
  runescribe: 'นักจารึกรูน',
  veil: 'จอมเวทผ้าคลุม',
  sunward: 'ผู้พิทักษ์สุริยัน',
  alchemist: 'นักปรุงอาคม',
  stargazer: 'โหราจารย์ดารา',
});

export const PLAYER_OUTFIT_COLORS = Object.freeze({
  original: { label: 'สีตามภาพต้นแบบ', shades: ['#263a32', '#3d5540', '#5a7651', '#87a16a', '#b3c48a'] },
  moss: { label: 'เขียวมอส', shades: ['#263a32', '#3d5540', '#5a7651', '#87a16a', '#b3c48a'] },
  ember: { label: 'แดงถ่านไฟ', shades: ['#412733', '#663443', '#a34856', '#dc7070', '#f7a283'] },
  tidal: { label: 'น้ำเงินสมุทร', shades: ['#263149', '#354e74', '#4576a5', '#6eacd2', '#a9d9ec'] },
  dusk: { label: 'ม่วงสนธยา', shades: ['#3d294a', '#593d6a', '#795295', '#ac7dc7', '#dcb3e5'] },
  ochre: { label: 'ทองอำพัน', shades: ['#43302a', '#694838', '#987044', '#cba252', '#efd085'] },
  silver: { label: 'เงินหมอก', shades: ['#2e3442', '#454d60', '#70788a', '#aeb7c3', '#d8dbe0'] },
});

export const ORIGINAL_OUTFIT_COLOR = Object.freeze({
  runescribe: 'moss', veil: 'dusk', sunward: 'ember', alchemist: 'tidal', stargazer: 'dusk',
});

export const DEFAULT_APPEARANCE = Object.freeze({ style: 'runescribe', color: 'moss' });

export function isPlayerAppearance(value) {
  return value !== null && typeof value === 'object'
    && typeof value.style === 'string' && typeof value.color === 'string'
    && Object.hasOwn(PLAYER_STYLES, value.style)
    && Object.hasOwn(PLAYER_OUTFIT_COLORS, value.color);
}
