// js/modules/reminder/index.js
import { Storage } from '../../core/storage.js';

export class ReminderManager {
  constructor() {
    this.reminders = Storage.get('reminders', []);
    this.intervalId = null;
    this._requestPermission();
  }

  // درخواست مجوز اعلان
  _requestPermission() {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }

  // افزودن یادآوری جدید
  addReminder(title, message, time, repeat = false) {
    const reminder = {
      id: Date.now(),
      title,
      message,
      time: new Date(time).getTime(), // زمان به میلی‌ثانیه
      repeat,
      active: true
    };
    this.reminders.push(reminder);
    this._save();
    return reminder;
  }

  // حذف یادآوری
  removeReminder(id) {
    this.reminders = this.reminders.filter(r => r.id !== id);
    this._save();
  }

  // دریافت لیست یادآوری‌های فعال
  getActiveReminders() {
    return this.reminders.filter(r => r.active);
  }

  // شروع بررسی یادآوری‌ها (هر ۳۰ ثانیه)
  startMonitoring() {
    if (this.intervalId) return;
    this.intervalId = setInterval(() => {
      this._checkReminders();
    }, 30000);
  }

  // توقف بررسی
  stopMonitoring() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  _checkReminders() {
    const now = Date.now();
    const dueReminders = this.reminders.filter(r => r.active && r.time <= now);
    
    dueReminders.forEach(reminder => {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(reminder.title, {
          body: reminder.message,
          icon: '/assets/icon-192.png'
        });
      } else {
        // اگر نوتیفیکیشن مجاز نباشد، در کنسول لاگ می‌شود
        console.warn(`یادآوری: ${reminder.title} - ${reminder.message}`);
      }
      
      // اگر تکراری نباشد، غیرفعال شود
      if (!reminder.repeat) {
        reminder.active = false;
      } else {
        // اگر تکراری باشد، زمان را یک روز به جلو ببر
        reminder.time = now + 24 * 60 * 60 * 1000; // ۲۴ ساعت بعد
      }
      this._save();
    });
  }

  _save() {
    Storage.set('reminders', this.reminders);
  }
}