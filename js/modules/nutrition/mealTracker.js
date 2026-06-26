// js/modules/nutrition/mealTracker.js
import { Storage } from '../../core/storage.js';
import { foodDB } from './foodDB.js';

export class MealTracker {
  constructor() {
    this.meals = Storage.get('dailyMeals', []);
    this.date = new Date().toDateString();
  }

  // افزودن یک وعده غذایی
  addMeal(foodId, servings = 1, mealType = 'other') {
    const allFoods = [...foodDB.persian, ...foodDB.general];
    const food = allFoods.find(f => f.id === foodId);
    if (!food) return false;

    this.meals.push({
      id: Date.now(),
      date: this.date,
      mealType: mealType, // breakfast, lunch, dinner, snack, other
      foodId: food.id,
      foodName: food.name,
      servings: servings,
      calories: Math.round(food.calories * servings),
      protein: Math.round(food.protein * servings * 10) / 10,
      carbs: Math.round(food.carbs * servings * 10) / 10,
      fat: Math.round(food.fat * servings * 10) / 10
    });
    this._save();
    return true;
  }

  // دریافت مجموع امروز
  getTodayTotals() {
    const todayMeals = this.meals.filter(m => m.date === this.date);
    return todayMeals.reduce((acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }

  // دریافت وعده‌های امروز به تفکیک نوع
  getTodayMeals() {
    return this.meals.filter(m => m.date === this.date);
  }

  // حذف یک وعده
  removeMeal(mealId) {
    this.meals = this.meals.filter(m => m.id !== mealId);
    this._save();
  }

  _save() {
    Storage.set('dailyMeals', this.meals);
  }

  // تنظیم اهداف کالری و ماکرو برای کاربر (می‌توان از تنظیمات خواند)
  getUserGoals() {
    const profile = Storage.get('userProfile', { weight: 75, height: 175, age: 25, gender: 'male', activity: 'moderate', goal: 'maintain' });
    // محاسبه با استفاده از NutritionCalculator موجود
    // اما برای سادگی، یک مقدار پیش‌فرض برمی‌گردانیم
    return {
      calories: 2200,
      protein: 150,
      carbs: 250,
      fat: 70
    };
  }
}