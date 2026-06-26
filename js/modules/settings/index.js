import { Storage } from '../../core/storage.js';

export function exportData() {
  const data = {
    workouts: Storage.get('workouts', []),
    progress: Storage.get('progress', []),
    theme: Storage.get('theme', 'dark'),
    exportDate: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fitplus-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.workouts) Storage.set('workouts', data.workouts);
      if (data.progress) Storage.set('progress', data.progress);
      if (data.theme) Storage.set('theme', data.theme);
      alert('بازیابی با موفقیت انجام شد. صفحه را رفرش کنید.');
      window.location.reload();
    } catch {
      alert('فایل نامعتبر است.');
    }
  };
  reader.readAsText(file);
}

export function resetAll() {
  if (confirm('آیا مطمئن هستید؟ تمام داده‌ها پاک می‌شوند!')) {
    Storage.clear();
    window.location.reload();
  }
}