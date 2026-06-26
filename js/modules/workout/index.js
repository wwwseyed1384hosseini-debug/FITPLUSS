import { Storage } from '../../core/storage.js';
import { exerciseDB } from '../exercises/data.js';

export class WorkoutManager {
  constructor() {
    this.workouts = Storage.get('workouts', []);
  }

  create(name, exercises = []) {
    const workout = {
      id: Date.now(),
      name,
      date: new Date().toISOString(),
      exercises: exercises.map(ex => ({
        ...ex,
        sets: ex.sets || 4,
        reps: ex.reps || 10,
        weight: ex.weight || 0,
        rest: ex.rest || 60,
        rpe: 0,
        rir: 0,
        actualReps: 0
      }))
    };
    this.workouts.push(workout);
    this.save();
    return workout;
  }

  addExercise(workoutId, exerciseId, sport, sets, reps, weight) {
    const w = this.workouts.find(w => w.id === workoutId);
    if (!w) return;
    const ex = exerciseDB[sport]?.find(e => e.id === exerciseId);
    if (!ex) return;
    w.exercises.push({ ...ex, sets, reps, weight, rpe: 0, rir: 0 });
    this.save();
  }

  calculateVolume(workoutId) {
    const w = this.workouts.find(w => w.id === workoutId);
    if (!w) return 0;
    return w.exercises.reduce((sum, ex) => sum + (ex.sets * ex.reps * ex.weight), 0);
  }

  calculateIntensity(workoutId) {
    // میانگین وزنه نسبت به 1RM (فرضی)
    // پیاده‌سازی کامل با فرمول‌های پیشرفته در نسخه نهایی
    const w = this.workouts.find(w => w.id === workoutId);
    if (!w || !w.exercises.length) return 0;
    const avgWeight = w.exercises.reduce((s, ex) => s + ex.weight, 0) / w.exercises.length;
    return Math.min(avgWeight / 100, 1); // مثال
  }

  estimateRPE(exercise) {
    // فرمول ساده: RPE = 10 - (تکرارهای باقیمانده) 
    // برای نمونه عدد تصادفی ۶ تا ۹
    return 6 + Math.floor(Math.random() * 4);
  }

  save() {
    Storage.set('workouts', this.workouts);
  }

  getLastWorkout() {
    return this.workouts[this.workouts.length - 1] || null;
  }
}