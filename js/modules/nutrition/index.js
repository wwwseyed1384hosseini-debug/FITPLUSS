export class NutritionCalculator {
  static bmr(gender, weight, height, age) {
    if (gender === 'male') {
      return 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      return 10 * weight + 6.25 * height - 5 * age - 161;
    }
  }

  static tdee(bmr, activity) {
    const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, extreme: 1.9 };
    return bmr * (factors[activity] || 1.2);
  }

  static macros(calories, goal = 'maintain') {
    const ratios = {
      loss: { p: 0.40, c: 0.30, f: 0.30 },
      maintain: { p: 0.30, c: 0.40, f: 0.30 },
      gain: { p: 0.30, c: 0.50, f: 0.20 }
    };
    const r = ratios[goal] || ratios.maintain;
    return {
      protein: Math.round((calories * r.p) / 4),
      carbs: Math.round((calories * r.c) / 4),
      fat: Math.round((calories * r.f) / 9)
    };
  }
}