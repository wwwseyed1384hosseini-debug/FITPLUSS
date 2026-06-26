import { Storage } from '../../core/storage.js';
import { WorkoutManager } from '../workout/index.js';
import { ProgressTracker } from '../progress/index.js';

export class StatsDashboard {
  constructor() {
    this.workoutMgr = new WorkoutManager();
    this.progress = new ProgressTracker();
  }

  getTotalWorkouts() {
    return this.workoutMgr.workouts.length;
  }

  getTotalVolume() {
    return this.workoutMgr.workouts.reduce((sum, w) => {
      return sum + w.exercises.reduce((s, ex) => s + (ex.sets * ex.reps * ex.weight), 0);
    }, 0);
  }

  getPR() {
    // پیدا کردن بیشترین وزن در هر حرکت
    const prs = {};
    for (const w of this.workoutMgr.workouts) {
      for (const ex of w.exercises) {
        if (!prs[ex.id] || ex.weight > prs[ex.id]) {
          prs[ex.id] = { weight: ex.weight, name: ex.nameFa, date: w.date };
        }
      }
    }
    return prs;
  }

  getWeeklyAverage() {
    // میانگین حجم هفتگی
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekly = this.workoutMgr.workouts.filter(w => new Date(w.date) >= weekAgo);
    if (!weekly.length) return 0;
    const totalVol = weekly.reduce((sum, w) => sum + this.workoutMgr.calculateVolume(w.id), 0);
    return Math.round(totalVol / weekly.length);
  }
}