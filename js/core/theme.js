// js/core/theme.js
import { Storage } from './storage.js';

// تعریف تم‌های موجود (شش تم)
export const THEMES = [
  { id: 'dark-blue', label: 'آبی تیره', icon: '🌙', isDark: true },
  { id: 'dark-green', label: 'سبز تیره', icon: '🌙', isDark: true },
  { id: 'dark-purple', label: 'بنفش تیره', icon: '🌙', isDark: true },
  { id: 'light-blue', label: 'آبی روشن', icon: '☀️', isDark: false },
  { id: 'light-orange', label: 'نارنجی روشن', icon: '☀️', isDark: false },
  { id: 'light-green', label: 'سبز روشن', icon: '☀️', isDark: false }
];

// دریافت تم فعلی (از localStorage) یا پیش‌فرض
export function initTheme() {
  const themeId = Storage.get('theme', 'dark-blue');
  applyTheme(themeId);
  return themeId;
}

// اعمال یک تم خاص
export function applyTheme(themeId) {
  document.documentElement.setAttribute('data-theme', themeId);
  Storage.set('theme', themeId);
}

// تغییر به تم بعدی (برای دکمه‌ی قدیمی)
export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const currentIndex = THEMES.findIndex(t => t.id === current);
  const nextIndex = (currentIndex + 1) % THEMES.length;
  const nextTheme = THEMES[nextIndex];
  applyTheme(nextTheme.id);
  return nextTheme.id;
}