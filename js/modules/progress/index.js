import { Storage } from '../../core/storage.js';

export class ProgressTracker {
  constructor() {
    this.records = Storage.get('progress', []);
  }

  add(data) {
    const record = {
      date: new Date().toISOString(),
      weight: data.weight || 0,
      arm: data.arm || 0,
      chest: data.chest || 0,
      thigh: data.thigh || 0,
      calf: data.calf || 0,
      waist: data.waist || 0,
      hip: data.hip || 0,
      bodyFat: data.bodyFat || 0,
      photo: data.photo || '' // base64
    };
    // محاسبه خودکار BMI و FFMI
    record.bmi = (record.weight / ((data.height || 175) / 100) ** 2);
    record.ffmi = record.weight * (1 - record.bodyFat / 100);
    this.records.push(record);
    this.save();
    return record;
  }

  getLatest() {
    return this.records[this.records.length - 1] || null;
  }

  getFieldHistory(field, limit = 10) {
    const recent = this.records.slice(-limit);
    return {
      labels: recent.map(r => new Date(r.date).toLocaleDateString('fa-IR')),
      values: recent.map(r => r[field] || 0)
    };
  }

  save() {
    Storage.set('progress', this.records);
  }
}