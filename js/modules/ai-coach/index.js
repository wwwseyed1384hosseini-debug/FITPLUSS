// js/modules/ai-coach/index.js
import { Storage } from '../../core/storage.js';
import { WorkoutManager } from '../workout/index.js';
import { ProgressTracker } from '../progress/index.js';

export class AICoach {
  constructor() {
    this.workoutMgr = new WorkoutManager();
    this.progress = new ProgressTracker();
    this.userData = Storage.get('userProfile', { weight: 75, height: 175, age: 25, gender: 'male' });
  }

  analyzeWorkout(workoutId) {
    const workout = this.workoutMgr.workouts.find(w => w.id === workoutId);
    if (!workout) return null;

    const volume = this.workoutMgr.calculateVolume(workoutId);
    const intensity = this.workoutMgr.calculateIntensity(workoutId);
    const avgRPE = workout.exercises.reduce((sum, ex) => sum + (ex.rpe || 0), 0) / (workout.exercises.length || 1);

    let feedback = {
      volumeScore: volume > 10000 ? 'عالی' : volume > 5000 ? 'خوب' : 'کم',
      intensityScore: intensity > 0.7 ? 'سنگین' : intensity > 0.4 ? 'متوسط' : 'سبک',
      rpeStatus: avgRPE > 8 ? 'چالش‌برانگیز' : avgRPE > 6 ? 'مؤثر' : 'آسان',
      advice: '',
      nextWorkout: null
    };

    if (volume > 15000 && avgRPE > 8) {
      feedback.advice = '⚠️ حجم و شدت بالا است. توصیه می‌شود جلسه بعدی را سبک‌تر (تکرار کمتر، وزنه کمتر) شروع کنید و بر ریکاوری تمرکز کنید.';
    } else if (volume < 3000 && avgRPE < 5) {
      feedback.advice = '💪 جلسه سبک بود. برای پیشرفت، در جلسه بعدی وزنه را ۵-۱۰٪ افزایش دهید یا تعداد تکرارها را بیشتر کنید.';
    } else {
      feedback.advice = '✅ عملکرد متعادل. به همین روند ادامه دهید و هفته آینده وزنه را ۲.۵٪ افزایش دهید.';
    }

    feedback.nextWorkout = this.suggestProgressiveOverload(workoutId);
    return feedback;
  }

  suggestProgressiveOverload(lastWorkoutId) {
    const lastWorkout = this.workoutMgr.workouts.find(w => w.id === lastWorkoutId);
    if (!lastWorkout) return null;

    return lastWorkout.exercises.map(ex => {
      const increment = ex.weight * 0.025;
      const newWeight = Math.round((ex.weight + increment) * 2) / 2;
      return {
        id: ex.id,
        name: ex.nameFa,
        suggestedSets: ex.sets,
        suggestedReps: ex.reps,
        suggestedWeight: newWeight > ex.weight ? newWeight : ex.weight + 2.5,
        advice: `اگر در جلسه گذشته ${ex.reps} تکرار را با فرم کامل انجام دادید، این جلسه وزنه را به ${newWeight} کیلوگرم افزایش دهید.`
      };
    });
  }

  calculateRIR(exercise, actualReps) {
    const maxReps = exercise.reps + 3;
    return maxReps - actualReps;
  }

  getRecoveryAdvice() {
    const latest = this.progress.getLatest();
    if (!latest) return 'هنوز داده‌ای ثبت نشده. شروع به ثبت پیشرفت کنید.';
    const lastWorkout = this.workoutMgr.getLastWorkout();
    if (!lastWorkout) return 'هنوز تمرینی ثبت نشده.';

    const volume = this.workoutMgr.calculateVolume(lastWorkout.id);
    const hoursSinceLast = (Date.now() - new Date(lastWorkout.date).getTime()) / (1000 * 60 * 60);

    if (volume > 15000 && hoursSinceLast < 48) {
      return '🛌 حجم تمرین بالا بوده. حداقل ۴۸ ساعت استراحت کامل توصیه می‌شود. در این مدت پروتئین کافی مصرف کنید.';
    } else if (hoursSinceLast < 24) {
      return '💤 تمرین اخیراً انجام شده. استراحت و خواب کافی (۸ ساعت) اولویت است.';
    } else {
      return '🌟 وضعیت ریکاوری مناسب است. می‌توانید برای جلسه بعدی برنامه‌ریزی کنید.';
    }
  }
}