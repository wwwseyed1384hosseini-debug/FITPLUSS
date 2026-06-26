// js/modules/ai-engine/index.js
import { Storage } from '../../core/storage.js';

// ============================================================
// ۱. پایگاه دانش (Knowledge Base) - شامل قوانین و پارامترها
// ============================================================

const KNOWLEDGE_BASE = {
  // قوانین اصلی بر اساس سطح و هدف
  rules: [
    {
      id: 'rule-beginner-fat-loss',
      condition: (u) => u.level === 'مبتدی' && u.goal === 'چربی‌سوزی',
      result: { intensity: 'کم', volume: 'متوسط', frequency: 3, cardio: 20, restDays: 2, focus: ['کل بدن'] }
    },
    {
      id: 'rule-beginner-muscle-gain',
      condition: (u) => u.level === 'مبتدی' && u.goal === 'افزایش حجم',
      result: { intensity: 'متوسط', volume: 'بالا', frequency: 3, cardio: 0, restDays: 2, focus: ['کل بدن', 'پاها'] }
    },
    {
      id: 'rule-intermediate-fat-loss',
      condition: (u) => u.level === 'متوسط' && u.goal === 'چربی‌سوزی',
      result: { intensity: 'متوسط', volume: 'بالا', frequency: 4, cardio: 25, restDays: 1, focus: ['بالاتنه', 'پایین‌تنه'] }
    },
    {
      id: 'rule-intermediate-muscle-gain',
      condition: (u) => u.level === 'متوسط' && u.goal === 'افزایش حجم',
      result: { intensity: 'بالا', volume: 'بسیار بالا', frequency: 4, cardio: 0, restDays: 1, focus: ['سینه', 'پشت', 'پاها'] }
    },
    {
      id: 'rule-advanced-strength',
      condition: (u) => u.level === 'پیشرفته' && u.goal === 'قدرت',
      result: { intensity: 'بسیار بالا', volume: 'متوسط', frequency: 5, cardio: 10, restDays: 0, focus: ['اسکوات', 'ددلیفت', 'پرس'] }
    },
    {
      id: 'rule-advanced-muscle-gain',
      condition: (u) => u.level === 'پیشرفته' && u.goal === 'افزایش حجم',
      result: { intensity: 'بالا', volume: 'بسیار بالا', frequency: 5, cardio: 0, restDays: 0, focus: ['سینه', 'پشت', 'پاها', 'سرشانه'] }
    },
    // قانون پیش‌فرض
    {
      id: 'rule-default',
      condition: () => true,
      result: { intensity: 'متوسط', volume: 'متوسط', frequency: 3, cardio: 15, restDays: 2, focus: ['عمومی'] }
    }
  ],

  // ضرایب وزنی برای محاسبه شدت و حجم بر اساس سن
  ageMultipliers: {
    'کمتر از 20': 1.1,
    '20 تا 35': 1.0,
    '35 تا 50': 0.85,
    'بیشتر از 50': 0.70
  }
};

// ============================================================
// ۲. موتور استنتاج (Inference Engine)
// ============================================================

class InferenceEngine {
  constructor(userProfile) {
    this.userProfile = userProfile;
  }

  // اعمال قوانین و یافتن بهترین نتیجه
  infer() {
    for (const rule of KNOWLEDGE_BASE.rules) {
      if (rule.condition(this.userProfile)) {
        return { ...rule.result, ruleId: rule.id };
      }
    }
    // بازگشت قانون پیش‌فرض (در صورت عدم تطابق)
    return { ...KNOWLEDGE_BASE.rules[KNOWLEDGE_BASE.rules.length - 1].result, ruleId: 'rule-default' };
  }

  // اعمال ضریب سنی بر روی پیشنهادها
  applyAgeModifier(plan) {
    const age = this.userProfile.age || 25;
    let ageGroup = '20 تا 35';
    if (age < 20) ageGroup = 'کمتر از 20';
    else if (age > 50) ageGroup = 'بیشتر از 50';
    else if (age > 35) ageGroup = '35 تا 50';
    
    const multiplier = KNOWLEDGE_BASE.ageMultipliers[ageGroup] || 1.0;
    // شدت و حجم را متناسب با سن تعدیل می‌کنیم
    return {
      ...plan,
      intensityMultiplier: multiplier,
      adjustedFrequency: Math.max(2, Math.round(plan.frequency * multiplier)),
      adjustedCardio: Math.round(plan.cardio * multiplier)
    };
  }
}

// ============================================================
// ۳. الگوریتم ژنتیک (Genetic Algorithm) برای انتخاب بهترین حرکات
// ============================================================

class GeneticOptimizer {
  constructor(exercisePool, targetMuscles, maxTime = 60) {
    this.exercisePool = exercisePool; // لیست حرکات موجود
    this.targetMuscles = targetMuscles; // عضلات هدف
    this.maxTime = maxTime; // حداکثر زمان تمرین (دقیقه)
    this.populationSize = 20;
    this.generations = 10;
    this.mutationRate = 0.2;
  }

  // تابع فیتنس (شایستگی) - هرچه عضلات هدف بیشتر پوشش داده شوند و زمان کمتر شود، امتیاز بیشتر
  _fitness(chromosome) {
    // کروموزوم: آرایه‌ای از شناسه‌های حرکات
    let totalTime = 0;
    let coveredMuscles = new Set();
    let selectedExercises = [];

    for (const exId of chromosome) {
      const ex = this.exercisePool.find(e => e.id === exId);
      if (!ex) continue;
      // زمان تخمینی: ست * تکرار * 10 ثانیه + استراحت (به ثانیه)
      const estTime = (ex.sets * ex.reps * 10) + (ex.rest * (ex.sets - 1));
      totalTime += estTime / 60; // تبدیل به دقیقه
      if (totalTime > this.maxTime) break;

      selectedExercises.push(ex);
      // اضافه کردن عضله اصلی و کمکی
      coveredMuscles.add(ex.primaryMuscle);
      if (ex.secondaryMuscles) {
        for (const m of ex.secondaryMuscles) {
          coveredMuscles.add(m);
        }
      }
    }

    // امتیاز = تعداد عضلات هدف پوشش داده شده / زمان کل
    // هرچه عضلات هدف بیشتر پوشش داده شوند و زمان کمتر باشد، امتیاز بالاتر
    const score = (coveredMuscles.size / this.targetMuscles.length) * (1 / (totalTime / this.maxTime + 1));
    return {
      score: score,
      exercises: selectedExercises,
      totalTime: totalTime,
      coveredMuscles: coveredMuscles
    };
  }

  // ایجاد جمعیت اولیه
  _initializePopulation() {
    const population = [];
    for (let i = 0; i < this.populationSize; i++) {
      // انتخاب تصادفی ۳ تا ۶ حرکت
      const size = 3 + Math.floor(Math.random() * 4);
      const shuffled = [...this.exercisePool].sort(() => Math.random() - 0.5);
      const chromosome = shuffled.slice(0, size).map(e => e.id);
      population.push(chromosome);
    }
    return population;
  }

  // جهش (جایگزینی تصادفی یک حرکت با حرکت دیگر)
  _mutate(chromosome) {
    if (Math.random() > this.mutationRate) return chromosome;
    const idx = Math.floor(Math.random() * chromosome.length);
    const newEx = this.exercisePool[Math.floor(Math.random() * this.exercisePool.length)];
    const newChrom = [...chromosome];
    newChrom[idx] = newEx.id;
    return newChrom;
  }

  // ترکیب (تک‌نقطه‌ای)
  _crossover(parent1, parent2) {
    const cut = Math.floor(Math.random() * Math.min(parent1.length, parent2.length));
    const child = [...parent1.slice(0, cut), ...parent2.slice(cut)];
    // حذف حرکات تکراری
    return [...new Set(child)];
  }

  // اجرای الگوریتم ژنتیک
  optimize() {
    let population = this._initializePopulation();
    let bestSolution = null;
    let bestScore = -Infinity;

    for (let gen = 0; gen < this.generations; gen++) {
      // محاسبه فیتنس
      const scored = population.map(chrom => {
        const result = this._fitness(chrom);
        return { chrom, ...result };
      });
      scored.sort((a, b) => b.score - a.score);

      // بهترین جمعیت
      if (scored[0].score > bestScore) {
        bestScore = scored[0].score;
        bestSolution = scored[0];
      }

      // انتخاب والدین (چرخ‌رخانه)
      const parents = [];
      const totalScore = scored.reduce((sum, s) => sum + s.score, 0);
      for (let i = 0; i < 4; i++) {
        let pick = Math.random() * totalScore;
        for (const s of scored) {
          pick -= s.score;
          if (pick <= 0) {
            parents.push(s.chrom);
            break;
          }
        }
      }

      // نسل جدید
      const newPopulation = [];
      // حفظ ۲ تا از بهترین‌ها (الیتیسم)
      newPopulation.push(scored[0].chrom);
      newPopulation.push(scored[1].chrom);

      while (newPopulation.length < this.populationSize) {
        const p1 = parents[Math.floor(Math.random() * parents.length)];
        const p2 = parents[Math.floor(Math.random() * parents.length)];
        let child = this._crossover(p1, p2);
        child = this._mutate(child);
        newPopulation.push(child);
      }
      population = newPopulation;
    }

    return bestSolution;
  }
}

// ============================================================
// ۴. کلاس اصلی هوش مصنوعی (AI Engine)
// ============================================================

export class AIEngine {
  constructor() {
    this.userProfile = Storage.get('userProfile', {
      level: 'متوسط',
      goal: 'افزایش حجم',
      age: 25,
      gender: 'male',
      equipment: ['هالتر', 'دمبل', 'وزن بدن']
    });
  }

  // به‌روزرسانی پروفایل کاربر
  updateProfile(profile) {
    this.userProfile = { ...this.userProfile, ...profile };
    Storage.set('userProfile', this.userProfile);
  }

  // تولید برنامه‌ی هوشمند کامل
  generateWorkout(exerciseDB) {
    // ۱. استنتاج قوانین
    const inferEngine = new InferenceEngine(this.userProfile);
    let plan = inferEngine.infer();
    plan = inferEngine.applyAgeModifier(plan);

    // ۲. انتخاب بهترین حرکات با استفاده از الگوریتم ژنتیک
    const targetMuscles = plan.focus;
    // فیلتر کردن حرکات بر اساس تجهیزات و سطح کاربر
    let available = [];
    for (const sport of Object.keys(exerciseDB)) {
      const filtered = exerciseDB[sport].filter(ex => {
        const levelMatch = ex.level === this.userProfile.level;
        const equipMatch = ex.equipment.some(eq => this.userProfile.equipment.includes(eq));
        return levelMatch && equipMatch;
      });
      available = available.concat(filtered);
    }

    // اگر حرکتی یافت نشد، از همه حرکات استفاده کن
    if (available.length === 0) {
      for (const sport of Object.keys(exerciseDB)) {
        available = available.concat(exerciseDB[sport]);
      }
    }

    const optimizer = new GeneticOptimizer(available, targetMuscles, 60); // حداکثر ۶۰ دقیقه
    const result = optimizer.optimize();

    // ۳. ساخت برنامه‌ی نهایی
    const finalProgram = {
      name: `برنامه هوشمند ${plan.focus.join(' و ')}`,
      level: this.userProfile.level,
      goal: this.userProfile.goal,
      intensity: plan.intensity,
      frequency: plan.adjustedFrequency,
      cardio: plan.adjustedCardio,
      restDays: plan.restDays,
      exercises: result ? result.exercises : [],
      totalTime: result ? result.totalTime : 0,
      coveredMuscles: result ? Array.from(result.coveredMuscles) : [],
      aiAdvice: `بر اساس سطح ${this.userProfile.level} و هدف ${this.userProfile.goal}، این برنامه با شدت ${plan.intensity} و ${plan.adjustedFrequency} جلسه در هفته توصیه می‌شود.`
    };

    return finalProgram;
  }

  // پیش‌بینی وزن مناسب برای حرکت بر اساس سابقه (رگرسیون خطی ساده)
  predictWeight(exerciseId, history) {
    // history: آرایه‌ای از {weight, reps, date}
    if (!history || history.length < 2) {
      return 0; // داده کافی نیست
    }
    // میانگین وزنه‌های ثبت شده
    const avgWeight = history.reduce((sum, h) => sum + h.weight, 0) / history.length;
    // افزایش ۲.۵٪ برای جلسه بعد
    return Math.round((avgWeight * 1.025) * 2) / 2;
  }
}