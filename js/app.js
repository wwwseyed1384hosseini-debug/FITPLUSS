// ============================================================
// FitPlus - نسخه نهایی (رفع باگ تم‌ها + دیتابیس گسترده)
// ============================================================

import { initTheme, toggleTheme, applyTheme, THEMES } from './core/theme.js';
import { registerSW } from './core/pwa.js';
import { Storage } from './core/storage.js';
import { drawLineChart } from './utils/chart.js';
import { NutritionCalculator } from './modules/nutrition/index.js';
import { findByBarcode, searchFoods, foodDB } from './modules/nutrition/foodDB.js';
import { ReminderManager } from './modules/reminder/index.js';
import { AIEngine } from './modules/ai-engine/index.js';
import { loadDatabase } from './modules/exercises/generator.js';

// ---------- بارگذاری دیتابیس ----------
const fullDB = loadDatabase();

// ---------- کلاس‌های داخلی (مدیریت تمرین، پیشرفت، آمار، مربی) ----------
class WorkoutManager {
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
        rir: 0
      }))
    };
    this.workouts.push(workout);
    this.save();
    return workout;
  }
  addExercise(workoutId, exerciseId, sport, sets, reps, weight) {
    const w = this.workouts.find(w => w.id === workoutId);
    if (!w) return;
    const ex = fullDB[sport]?.find(e => e.id === exerciseId);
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
    const w = this.workouts.find(w => w.id === workoutId);
    if (!w || !w.exercises.length) return 0;
    const avgWeight = w.exercises.reduce((s, ex) => s + ex.weight, 0) / w.exercises.length;
    return Math.min(avgWeight / 100, 1);
  }
  estimateRPE(exercise) { return 6 + Math.floor(Math.random() * 4); }
  save() { Storage.set('workouts', this.workouts); }
  getLastWorkout() { return this.workouts[this.workouts.length - 1] || null; }
}

class ProgressTracker {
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
      photo: data.photo || ''
    };
    record.bmi = (record.weight / ((data.height || 175) / 100) ** 2);
    record.ffmi = record.weight * (1 - record.bodyFat / 100);
    this.records.push(record);
    this.save();
    return record;
  }
  getLatest() { return this.records[this.records.length - 1] || null; }
  getFieldHistory(field, limit = 10) {
    const recent = this.records.slice(-limit);
    return { labels: recent.map(r => new Date(r.date).toLocaleDateString('fa-IR')), values: recent.map(r => r[field] || 0) };
  }
  save() { Storage.set('progress', this.records); }
}

class StatsDashboard {
  constructor() {
    this.workoutMgr = new WorkoutManager();
    this.progress = new ProgressTracker();
  }
  getTotalWorkouts() { return this.workoutMgr.workouts.length; }
  getTotalVolume() {
    return this.workoutMgr.workouts.reduce((sum, w) => {
      return sum + w.exercises.reduce((s, ex) => s + (ex.sets * ex.reps * ex.weight), 0);
    }, 0);
  }
  getPR() {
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
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekly = this.workoutMgr.workouts.filter(w => new Date(w.date) >= weekAgo);
    if (!weekly.length) return 0;
    const totalVol = weekly.reduce((sum, w) => sum + this.workoutMgr.calculateVolume(w.id), 0);
    return Math.round(totalVol / weekly.length);
  }
}

class MealTracker {
  constructor() {
    this.meals = Storage.get('dailyMeals', []);
    this.date = new Date().toDateString();
  }
  addMeal(foodId, servings = 1, mealType = 'other') {
    const allFoods = [...foodDB.persian, ...foodDB.general, ...foodDB.packaged];
    const food = allFoods.find(f => f.id === foodId);
    if (!food) return false;
    this.meals.push({
      id: Date.now(),
      date: this.date,
      mealType,
      foodId: food.id,
      foodName: food.name,
      servings,
      calories: Math.round(food.calories * servings),
      protein: Math.round(food.protein * servings * 10) / 10,
      carbs: Math.round(food.carbs * servings * 10) / 10,
      fat: Math.round(food.fat * servings * 10) / 10
    });
    this._save();
    return true;
  }
  getTodayTotals() {
    const todayMeals = this.meals.filter(m => m.date === this.date);
    return todayMeals.reduce((acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }
  getTodayMeals() { return this.meals.filter(m => m.date === this.date); }
  removeMeal(mealId) {
    this.meals = this.meals.filter(m => m.id !== mealId);
    this._save();
  }
  _save() { Storage.set('dailyMeals', this.meals); }
  getUserGoals() {
    const diet = Storage.get('selectedDiet', 'maintain');
    const profile = Storage.get('userProfile', { weight: 75, height: 175, age: 25, gender: 'male', activity: 'moderate' });
    const bmr = NutritionCalculator.bmr(profile.gender, profile.weight, profile.height, profile.age);
    const tdee = NutritionCalculator.tdee(bmr, profile.activity);
    let targetCalories = tdee;
    if (diet === 'keto') targetCalories = tdee * 0.85;
    else if (diet === 'bulk') targetCalories = tdee * 1.15;
    else if (diet === 'cut') targetCalories = tdee * 0.80;
    else if (diet === 'elderly') targetCalories = tdee * 0.90;
    let ratios = { protein: 0.30, carbs: 0.40, fat: 0.30 };
    if (diet === 'keto') ratios = { protein: 0.25, carbs: 0.10, fat: 0.65 };
    else if (diet === 'bulk') ratios = { protein: 0.30, carbs: 0.55, fat: 0.15 };
    else if (diet === 'cut') ratios = { protein: 0.40, carbs: 0.30, fat: 0.30 };
    else if (diet === 'elderly') ratios = { protein: 0.25, carbs: 0.50, fat: 0.25 };
    return {
      calories: Math.round(targetCalories),
      protein: Math.round((targetCalories * ratios.protein) / 4),
      carbs: Math.round((targetCalories * ratios.carbs) / 4),
      fat: Math.round((targetCalories * ratios.fat) / 9)
    };
  }
}

// ---------- تنظیمات اولیه ----------
registerSW();
initTheme();
document.getElementById('themeToggle').addEventListener('click', () => {
  const theme = toggleTheme();
  document.getElementById('themeToggle').textContent = theme.includes('dark') ? '☀️' : '🌙';
});

// شروع یادآوری‌ها
const reminderManager = new ReminderManager();
reminderManager.startMonitoring();

// ---------- نویگیشن ----------
const navLinks = document.querySelectorAll('.nav-links li');
const main = document.getElementById('mainContent');

function navigate(pageName) {
  navLinks.forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`.nav-links li[data-page="${pageName}"]`);
  if (activeLink) activeLink.classList.add('active');
  renderPage(pageName);
}

navLinks.forEach(link => {
  link.addEventListener('click', () => navigate(link.dataset.page));
});

function renderPage(page) {
  switch(page) {
    case 'dashboard': renderDashboard(); break;
    case 'exercises': renderExercises(); break;
    case 'workout': renderWorkout(); break;
    case 'progress': renderProgress(); break;
    case 'nutrition': renderNutrition(); break;
    case 'coach': renderCoach(); break;
    case 'anatomy': renderAnatomy(); break;
    case 'calendar': renderCalendar(); break;
    case 'advanced-stats': renderAdvancedStats(); break;
    case 'settings': renderSettings(); break;
  }
}

// ---------- صفحات (همه بدون تغییر، فقط settings اصلاح شده) ----------
function renderDashboard() {
  const stats = new StatsDashboard();
  const latest = new ProgressTracker().getLatest();
  main.innerHTML = `
    <div class="page active">
      <h2>📊 داشبورد</h2>
      <div class="grid-3">
        <div class="card"><h3>کل تمرینات</h3><p style="font-size:2rem;">${stats.getTotalWorkouts()}</p></div>
        <div class="card"><h3>حجم کل (kg)</h3><p style="font-size:2rem;">${stats.getTotalVolume().toLocaleString()}</p></div>
        <div class="card"><h3>آخرین وزن</h3><p style="font-size:2rem;">${latest?.weight || '---'} kg</p></div>
      </div>
      <div class="card">
        <h3>میانگین حجم هفتگی</h3>
        <p style="font-size:1.5rem;">${stats.getWeeklyAverage().toLocaleString()} kg</p>
      </div>
      <div class="card">
        <h3>رکوردهای شخصی (PR)</h3>
        <div id="prList">${Object.values(stats.getPR()).map(p => `<div>🏆 ${p.name}: ${p.weight}kg (${new Date(p.date).toLocaleDateString('fa-IR')})</div>`).join('') || 'هنوز رکوردی ثبت نشده'}</div>
      </div>
    </div>
  `;
}

function renderExercises() {
  const sports = Object.keys(fullDB);
  main.innerHTML = `
    <div class="page active">
      <h2>🏋️ بانک حرکات (بیش از ۱۰۰۰ حرکت)</h2>
      <div style="display:flex;gap:1rem;margin-bottom:1.5rem;flex-wrap:wrap;">
        <input type="text" id="exSearch" placeholder="جستجو..." style="flex:1;padding:0.8rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
        <select id="exSport" style="padding:0.8rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
          <option value="">همه رشته‌ها</option>
          ${sports.map(s => `<option value="${s}">${s}</option>`).join('')}
        </select>
      </div>
      <div id="exerciseList" class="grid-2"></div>
    </div>
  `;
  function filterExercises() {
    const query = document.getElementById('exSearch').value;
    const sport = document.getElementById('exSport').value;
    let results = [];
    const targetSports = sport ? [sport] : sports;
    for (const s of targetSports) {
      const filtered = fullDB[s].filter(ex => 
        ex.nameFa.includes(query) || ex.nameEn.toLowerCase().includes(query.toLowerCase())
      );
      results = results.concat(filtered.map(ex => ({ ...ex, sport: s })));
    }
    const container = document.getElementById('exerciseList');
    if (!results.length) {
      container.innerHTML = '<div class="card">هیچ حرکتی یافت نشد.</div>';
      return;
    }
    container.innerHTML = results.slice(0, 50).map(ex => ` 
      <div class="card">
        <h4>${ex.nameFa} <small style="color:var(--text-secondary);">(${ex.nameEn})</small></h4>
        <p><strong>عضله اصلی:</strong> ${ex.primaryMuscle}</p>
        <p><strong>سطح:</strong> ${ex.level} | <strong>سختی:</strong> ${'⭐'.repeat(ex.difficulty)}</p>
        <p><strong>تجهیزات:</strong> ${ex.equipment.join('، ')}</p>
        <p><strong>ست/تکرار:</strong> ${ex.sets} × ${ex.reps}</p>
        <button class="btn btn-outline" onclick="addToWorkout('${ex.id}', '${ex.sport || 'bodybuilding'}')">➕ افزودن به برنامه</button>
      </div>
    `).join('');
  }
  document.getElementById('exSearch').addEventListener('input', filterExercises);
  document.getElementById('exSport').addEventListener('change', filterExercises);
  filterExercises();
  window.addToWorkout = (id, sport) => {
    const mgr = new WorkoutManager();
    let current = mgr.getLastWorkout();
    if (!current) {
      current = mgr.create(`برنامه ${new Date().toLocaleDateString('fa-IR')}`);
    }
    const ex = fullDB[sport]?.find(e => e.id === id);
    if (ex) {
      mgr.addExercise(current.id, ex.id, sport, ex.sets, ex.reps, 0);
      alert(`حرکت ${ex.nameFa} به برنامه اضافه شد.`);
    }
  };
}

function renderWorkout() {
  const mgr = new WorkoutManager();
  const workouts = mgr.workouts;
  main.innerHTML = `
    <div class="page active">
      <h2>📅 برنامه تمرینی</h2>
      <button class="btn" onclick="createNewWorkout()">➕ برنامه جدید</button>
      <div id="workoutList" style="margin-top:1.5rem;">
        ${workouts.slice().reverse().map(w => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;">
              <h3>${w.name}</h3>
              <span style="color:var(--text-secondary);">${new Date(w.date).toLocaleDateString('fa-IR')}</span>
            </div>
            <p><strong>حجم:</strong> ${mgr.calculateVolume(w.id)} kg</p>
            <div style="margin-top:0.5rem;">
              ${w.exercises.map(ex => `
                <div style="display:flex;justify-content:space-between;padding:0.3rem 0;border-bottom:1px solid var(--bg);">
                  <span>${ex.nameFa}</span>
                  <span>${ex.sets}×${ex.reps} @ ${ex.weight}kg | RPE: ${mgr.estimateRPE(ex)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('') || '<div class="card">هیچ برنامه‌ای ثبت نشده.</div>'}
      </div>
    </div>
  `;
  window.createNewWorkout = () => {
    const mgr = new WorkoutManager();
    mgr.create(`برنامه ${new Date().toLocaleDateString('fa-IR')}`);
    renderWorkout();
  };
}

function renderProgress() {
  const tracker = new ProgressTracker();
  const latest = tracker.getLatest();
  main.innerHTML = `
    <div class="page active">
      <h2>📈 ثبت پیشرفت</h2>
      <div class="card">
        <h3>ثبت جدید</h3>
        <form id="progressForm" style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
          <input type="number" placeholder="وزن (kg)" id="pWeight" required>
          <input type="number" placeholder="دور بازو (cm)" id="pArm">
          <input type="number" placeholder="دور سینه (cm)" id="pChest">
          <input type="number" placeholder="دور ران (cm)" id="pThigh">
          <input type="number" placeholder="درصد چربی" id="pBodyFat">
          <div style="display:flex;gap:0.5rem;">
            <button type="submit" class="btn">ذخیره</button>
          </div>
        </form>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>آخرین ثبت</h3>
          ${latest ? `
            <p>وزن: ${latest.weight} kg</p>
            <p>BMI: ${latest.bmi?.toFixed(1) || '---'}</p>
            <p>FFMI: ${latest.ffmi?.toFixed(1) || '---'}</p>
          ` : '<p>هنوز ثبت نشده</p>'}
        </div>
        <div class="card">
          <h3>نمودار وزن</h3>
          <canvas id="weightChart" style="width:100%;"></canvas>
        </div>
      </div>
    </div>
  `;
  document.getElementById('progressForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      weight: parseFloat(document.getElementById('pWeight').value),
      arm: parseFloat(document.getElementById('pArm').value) || 0,
      chest: parseFloat(document.getElementById('pChest').value) || 0,
      thigh: parseFloat(document.getElementById('pThigh').value) || 0,
      bodyFat: parseFloat(document.getElementById('pBodyFat').value) || 0
    };
    new ProgressTracker().add(data);
    renderProgress();
  });
  const data = tracker.getFieldHistory('weight');
  if (data.values.length > 1) {
    const canvas = document.getElementById('weightChart');
    setTimeout(() => drawLineChart(canvas, data.labels, data.values), 100);
  }
}

function renderNutrition() {
  const tracker = new MealTracker();
  const todayMeals = tracker.getTodayMeals();
  const totals = tracker.getTodayTotals();
  const goals = tracker.getUserGoals();
  const currentDiet = Storage.get('selectedDiet', 'maintain');
  const remaining = {
    calories: goals.calories - totals.calories,
    protein: goals.protein - totals.protein,
    carbs: goals.carbs - totals.carbs,
    fat: goals.fat - totals.fat
  };
  main.innerHTML = `
    <div class="page active">
      <h2>🥗 تغذیه پیشرفته</h2>
      <div class="card">
        <h3>🍽️ رژیم غذایی فعلی</h3>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.5rem;">
          <button class="btn ${currentDiet === 'maintain' ? 'active' : ''}" onclick="setDiet('maintain')">⚖️ حفظ</button>
          <button class="btn ${currentDiet === 'bulk' ? 'active' : ''}" onclick="setDiet('bulk')">📈 حجم</button>
          <button class="btn ${currentDiet === 'cut' ? 'active' : ''}" onclick="setDiet('cut')">🔥 چربی‌سوزی</button>
          <button class="btn ${currentDiet === 'keto' ? 'active' : ''}" onclick="setDiet('keto')">🥑 کتو</button>
          <button class="btn ${currentDiet === 'elderly' ? 'active' : ''}" onclick="setDiet('elderly')">👴 سالمندان</button>
        </div>
        <p style="margin-top:0.5rem;font-size:0.9rem;color:var(--text-secondary);">اهداف بر اساس رژیم تنظیم می‌شود.</p>
      </div>
      <div class="grid-2" style="margin-bottom:1.5rem;">
        <div class="card">
          <h3>📊 وضعیت امروز</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
            <div><strong>کالری:</strong> ${totals.calories} / ${goals.calories}</div>
            <div><strong>پروتئین:</strong> ${totals.protein}g / ${goals.protein}g</div>
            <div><strong>کربوهیدرات:</strong> ${totals.carbs}g / ${goals.carbs}g</div>
            <div><strong>چربی:</strong> ${totals.fat}g / ${goals.fat}g</div>
          </div>
          <hr style="margin:0.5rem 0;border-color:var(--bg);">
          <div style="font-size:0.9rem;color:var(--text-secondary);">
            <p>باقی‌مانده: کالری ${remaining.calories} | پروتئین ${remaining.protein}g</p>
          </div>
        </div>
        <div class="card">
          <h3>➕ افزودن وعده</h3>
          <form id="mealForm" style="display:flex;flex-direction:column;gap:0.5rem;">
            <input type="text" id="foodSearch" placeholder="جستجوی غذا (برنج، مرغ، کباب)..." style="padding:0.6rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
            <div id="searchResults" style="max-height:150px;overflow-y:auto;border:1px solid var(--bg);border-radius:8px;display:none;"></div>
            <div style="display:flex;gap:0.5rem;align-items:center;">
              <input type="text" id="barcodeInput" placeholder="کد بارکد (مثلاً 626000...)" style="flex:1;padding:0.6rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
              <button type="button" class="btn-outline" onclick="scanBarcode()">📷 اسکن</button>
            </div>
            <div style="display:flex;gap:0.5rem;">
              <select id="mealType" style="padding:0.6rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);flex:1;">
                <option value="breakfast">صبحانه</option>
                <option value="lunch">ناهار</option>
                <option value="dinner">شام</option>
                <option value="snack">میان‌وعده</option>
                <option value="other">سایر</option>
              </select>
              <input type="number" id="servings" value="1" min="0.5" step="0.5" style="width:60px;padding:0.6rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
              <span style="display:flex;align-items:center;">سرو</span>
            </div>
            <button type="submit" class="btn" id="addMealBtn" disabled>ثبت وعده</button>
          </form>
        </div>
      </div>
      <div class="card">
        <h3>📋 وعده‌های ثبت شده امروز</h3>
        ${todayMeals.length === 0 ? '<p style="color:var(--text-secondary);">هنوز غذایی ثبت نشده.</p>' : `
          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            ${todayMeals.map(m => `
              <div style="display:flex;justify-content:space-between;padding:0.5rem;background:var(--bg);border-radius:8px;">
                <div>
                  <strong>${m.foodName}</strong> (${m.servings} سرو) 
                  <span style="font-size:0.8rem;color:var(--text-secondary);">${m.mealType === 'breakfast' ? '🌅' : m.mealType === 'lunch' ? '🌞' : m.mealType === 'dinner' ? '🌙' : '🍱'}</span>
                </div>
                <div style="display:flex;align-items:center;gap:1rem;">
                  <span>${m.calories} کالری | P:${m.protein}g C:${m.carbs}g F:${m.fat}g</span>
                  <button onclick="removeMeal(${m.id})" style="background:transparent;border:none;color:#dc3545;cursor:pointer;">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
  const searchInput = document.getElementById('foodSearch');
  const resultsDiv = document.getElementById('searchResults');
  const addBtn = document.getElementById('addMealBtn');
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    if (query.length < 2) {
      resultsDiv.style.display = 'none';
      addBtn.disabled = true;
      return;
    }
    const results = searchFoods(query);
    if (results.length === 0) {
      resultsDiv.innerHTML = '<div style="padding:0.5rem;color:var(--text-secondary);">غذایی یافت نشد.</div>';
      resultsDiv.style.display = 'block';
      addBtn.disabled = true;
      return;
    }
    resultsDiv.innerHTML = results.map(f => `
      <div style="padding:0.4rem;border-bottom:1px solid var(--bg);cursor:pointer;" onclick="selectFood('${f.id}', '${f.name}', ${f.calories})">
        ${f.name} (${f.calories} کالری)
      </div>
    `).join('');
    resultsDiv.style.display = 'block';
  });
  window.selectFood = (id, name, cal) => {
    document.getElementById('foodSearch').value = name;
    document.getElementById('foodSearch').dataset.foodId = id;
    resultsDiv.style.display = 'none';
    addBtn.disabled = false;
  };
  window.scanBarcode = function() {
    const barcode = document.getElementById('barcodeInput').value.trim();
    if (!barcode) {
      alert('لطفاً کد بارکد را وارد کنید.');
      return;
    }
    const food = findByBarcode(barcode);
    if (!food) {
      alert('این بارکد در دیتابیس موجود نیست. لطفاً به‌صورت دستی جستجو کنید.');
      return;
    }
    document.getElementById('foodSearch').value = food.name;
    document.getElementById('foodSearch').dataset.foodId = food.id;
    addBtn.disabled = false;
    alert(`✅ ${food.name} پیدا شد! (${food.calories} کالری در هر سرو)`);
  };
  window.setDiet = function(diet) {
    Storage.set('selectedDiet', diet);
    renderNutrition();
  };
  document.getElementById('mealForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const foodId = document.getElementById('foodSearch').dataset.foodId;
    if (!foodId) return alert('لطفاً یک غذا را از لیست انتخاب کنید.');
    const servings = parseFloat(document.getElementById('servings').value) || 1;
    const mealType = document.getElementById('mealType').value;
    const tracker = new MealTracker();
    tracker.addMeal(foodId, servings, mealType);
    renderNutrition();
  });
  window.removeMeal = (id) => {
    if (confirm('آیا مطمئن هستید؟')) {
      const tracker = new MealTracker();
      tracker.removeMeal(id);
      renderNutrition();
    }
  };
}

function renderCoach() {
  const ai = new AIEngine();
  const currentProfile = Storage.get('userProfile', { level: 'متوسط', goal: 'افزایش حجم', age: 25, equipment: ['هالتر', 'دمبل', 'وزن بدن'] });
  main.innerHTML = `
    <div class="page active">
      <h2>🧠 هوش مصنوعی اختصاصی FitPlus</h2>
      <div class="grid-2">
        <div class="card">
          <h3>⚙️ تنظیم پروفایل</h3>
          <form id="aiProfileForm" style="display:flex;flex-direction:column;gap:0.5rem;">
            <label>سطح تمرین:</label>
            <select id="aiLevel" style="padding:0.5rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
              <option value="مبتدی" ${currentProfile.level === 'مبتدی' ? 'selected' : ''}>مبتدی</option>
              <option value="متوسط" ${currentProfile.level === 'متوسط' ? 'selected' : ''}>متوسط</option>
              <option value="پیشرفته" ${currentProfile.level === 'پیشرفته' ? 'selected' : ''}>پیشرفته</option>
            </select>
            <label>هدف اصلی:</label>
            <select id="aiGoal" style="padding:0.5rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
              <option value="افزایش حجم" ${currentProfile.goal === 'افزایش حجم' ? 'selected' : ''}>افزایش حجم</option>
              <option value="چربی‌سوزی" ${currentProfile.goal === 'چربی‌سوزی' ? 'selected' : ''}>چربی‌سوزی</option>
              <option value="قدرت" ${currentProfile.goal === 'قدرت' ? 'selected' : ''}>قدرت</option>
              <option value="تندرستی" ${currentProfile.goal === 'تندرستی' ? 'selected' : ''}>تندرستی</option>
            </select>
            <label>سن:</label>
            <input type="number" id="aiAge" value="${currentProfile.age || 25}" style="padding:0.5rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
            <button type="submit" class="btn">💾 ذخیره و تولید برنامه</button>
          </form>
        </div>
        <div class="card">
          <h3>📋 آخرین برنامه‌ی هوشمند</h3>
          <div id="aiResult">
            <p style="color:var(--text-secondary);">پروفایل خود را تنظیم کنید و دکمه را بزنید.</p>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('aiProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const level = document.getElementById('aiLevel').value;
    const goal = document.getElementById('aiGoal').value;
    const age = parseInt(document.getElementById('aiAge').value) || 25;
    ai.updateProfile({ level, goal, age });
    const program = ai.generateWorkout(fullDB);
    const resultDiv = document.getElementById('aiResult');
    resultDiv.innerHTML = `
      <h4>${program.name}</h4>
      <p><strong>سطح:</strong> ${program.level} | <strong>هدف:</strong> ${program.goal}</p>
      <p><strong>شدت:</strong> ${program.intensity} | <strong>فرکانس:</strong> ${program.frequency} جلسه در هفته</p>
      <p><strong>هوازی پیشنهادی:</strong> ${program.cardio} دقیقه</p>
      <p><strong>عضلات هدف:</strong> ${program.coveredMuscles.join('، ')}</p>
      <div style="margin-top:0.5rem;background:var(--bg);padding:0.5rem;border-radius:8px;">
        <strong>توصیه‌ی هوش مصنوعی:</strong>
        <p style="font-size:0.9rem;">${program.aiAdvice}</p>
      </div>
      <div style="margin-top:0.5rem;">
        <strong>حرکات پیشنهادی (${program.exercises.length} حرکت):</strong>
        <ul style="list-style-type:none;padding:0;">
          ${program.exercises.map(ex => `
            <li style="padding:0.3rem 0;border-bottom:1px solid var(--bg);">
              ${ex.nameFa} - ${ex.sets}×${ex.reps} | ${ex.equipment.join('، ')}
            </li>
          `).join('')}
        </ul>
        <p style="font-size:0.8rem;color:var(--text-secondary);">زمان تخمینی: ${Math.round(program.totalTime)} دقیقه</p>
      </div>
      <button class="btn" onclick="saveAIPlanToWorkout()" style="margin-top:0.5rem;">➕ ذخیره به عنوان برنامه تمرینی</button>
    `;
    window._lastAIPlan = program;
  });
  window.saveAIPlanToWorkout = function() {
    const program = window._lastAIPlan;
    if (!program) { alert('ابتدا یک برنامه تولید کنید.'); return; }
    const mgr = new WorkoutManager();
    const exercises = program.exercises.map(ex => ({
      id: ex.id,
      nameFa: ex.nameFa,
      nameEn: ex.nameEn,
      sport: Object.keys(fullDB).find(s => fullDB[s].some(e => e.id === ex.id)) || 'bodybuilding',
      sets: ex.sets,
      reps: ex.reps,
      weight: 0,
      rest: ex.rest
    }));
    mgr.create(program.name, exercises);
    alert(`برنامه "${program.name}" با موفقیت ذخیره شد.`);
    navigate('workout');
  };
}

function renderAnatomy() {
  const muscleMap = {};
  for (const sport of Object.keys(fullDB)) {
    for (const ex of fullDB[sport]) {
      const muscle = ex.primaryMuscle;
      if (!muscleMap[muscle]) muscleMap[muscle] = [];
      muscleMap[muscle].push({ name: ex.nameFa, sport });
    }
  }
  const muscles = Object.keys(muscleMap).sort();
  main.innerHTML = `
    <div class="page active">
      <h2>🦴 آناتومی عضلات (نمای سه‌بعدی - Placeholder)</h2>
      <div class="grid-2">
        <div class="card" style="text-align:center;">
          <h3>نمای بدن (Front)</h3>
          <div style="width:100%;max-width:300px;margin:0 auto;border:2px solid var(--primary);border-radius:50px 50px 20px 20px;background:var(--surface);padding:1rem;position:relative;aspect-ratio:1/1.5;">
            <svg viewBox="0 0 100 150" style="width:100%;height:100%;">
              <ellipse cx="50" cy="35" rx="25" ry="20" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <text x="50" y="40" text-anchor="middle" font-size="6" fill="var(--text)">سینه</text>
              <rect x="35" y="55" width="30" height="25" rx="5" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <text x="50" y="68" text-anchor="middle" font-size="6" fill="var(--text)">شکم</text>
              <ellipse cx="15" cy="35" rx="8" ry="15" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <ellipse cx="85" cy="35" rx="8" ry="15" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <text x="15" y="40" text-anchor="middle" font-size="5" fill="var(--text)">بازو</text>
              <text x="85" y="40" text-anchor="middle" font-size="5" fill="var(--text)">بازو</text>
              <ellipse cx="35" cy="110" rx="15" ry="25" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <ellipse cx="65" cy="110" rx="15" ry="25" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <text x="35" y="115" text-anchor="middle" font-size="6" fill="var(--text)">ران</text>
              <text x="65" y="115" text-anchor="middle" font-size="6" fill="var(--text)">ران</text>
              <ellipse cx="40" cy="145" rx="10" ry="15" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <ellipse cx="60" cy="145" rx="10" ry="15" fill="rgba(233, 69, 96, 0.3)" stroke="var(--primary)" stroke-width="1"/>
              <text x="40" y="150" text-anchor="middle" font-size="5" fill="var(--text)">ساق</text>
              <text x="60" y="150" text-anchor="middle" font-size="5" fill="var(--text)">ساق</text>
            </svg>
          </div>
          <p style="margin-top:0.5rem;font-size:0.8rem;color:var(--text-secondary);">برای مشاهده حرکات هر عضله، از بخش جستجو استفاده کنید.</p>
        </div>
        <div class="card">
          <h3>جستجوی عضله</h3>
          <input type="text" id="muscleSearch" placeholder="نام عضله را وارد کنید..." style="width:100%;padding:0.8rem;border-radius:8px;border:1px solid var(--text-secondary);background:var(--surface);color:var(--text);">
          <div id="muscleResults" style="margin-top:1rem;max-height:400px;overflow-y:auto;">
            ${muscles.slice(0, 20).map(m => `
              <div class="card" onclick="showMuscleExercises('${m}')" style="cursor:pointer;padding:0.5rem;">
                <h4>💪 ${m}</h4>
                <small>${muscleMap[m].length} حرکت</small>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  window.showMuscleExercises = (muscle) => {
    const exercises = [];
    for (const sport of Object.keys(fullDB)) {
      for (const ex of fullDB[sport]) {
        if (ex.primaryMuscle === muscle) {
          exercises.push(`${ex.nameFa} (${sport})`);
        }
      }
    }
    alert(`حرکات مربوط به عضله ${muscle}:\n\n${exercises.slice(0, 30).join('\n')}${exercises.length > 30 ? `\n... و ${exercises.length - 30} حرکت دیگر` : ''}`);
  };
  document.getElementById('muscleSearch').addEventListener('input', (e) => {
    const query = e.target.value.trim();
    const container = document.getElementById('muscleResults');
    if (!query) {
      container.innerHTML = muscles.slice(0, 20).map(m => `
        <div class="card" onclick="showMuscleExercises('${m}')" style="cursor:pointer;padding:0.5rem;">
          <h4>💪 ${m}</h4>
          <small>${muscleMap[m].length} حرکت</small>
        </div>
      `).join('');
      return;
    }
    const filtered = muscles.filter(m => m.includes(query));
    if (!filtered.length) {
      container.innerHTML = '<div class="card">عضله‌ای یافت نشد.</div>';
      return;
    }
    container.innerHTML = filtered.map(m => `
      <div class="card" onclick="showMuscleExercises('${m}')" style="cursor:pointer;padding:0.5rem;">
        <h4>💪 ${m}</h4>
        <small>${muscleMap[m].length} حرکت</small>
      </div>
    `).join('');
  });
}

function renderCalendar() {
  const mgr = new WorkoutManager();
  const workouts = mgr.workouts;
  let streak = 0;
  if (workouts.length > 0) {
    const dates = workouts.map(w => new Date(w.date).toDateString());
    const uniqueDates = [...new Set(dates)].sort((a,b) => new Date(b) - new Date(a));
    let current = new Date(uniqueDates[0]);
    while (uniqueDates.includes(current.toDateString())) {
      streak++;
      current.setDate(current.getDate() - 1);
    }
  }
  const weekDays = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    const hasWorkout = workouts.some(w => new Date(w.date).toDateString() === dateStr);
    weekDays.push({ date: d, hasWorkout, dayName: d.toLocaleDateString('fa-IR', { weekday: 'short' }) });
  }
  const reminders = reminderManager.getActiveReminders();
  main.innerHTML = `
    <div class="page active">
      <h2>🗓️ تقویم و یادآوری</h2>
      <div class="grid-2">
        <div class="card">
          <h3>🔥 استریک (Streak)</h3>
          <p style="font-size:3rem;text-align:center;color:var(--primary);">${streak} روز</p>
          <p style="text-align:center;">روزهای متوالی تمرین</p>
        </div>
        <div class="card">
          <h3>📅 هفته جاری</h3>
          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0.5rem;text-align:center;">
            ${weekDays.map(day => `
              <div style="background:${day.hasWorkout ? 'var(--primary)' : 'var(--bg)'};color:${day.hasWorkout ? '#fff' : 'var(--text)'};padding:0.5rem;border-radius:8px;font-size:0.8rem;">
                <div>${day.dayName}</div>
                <div>${day.date.getDate()}</div>
                <div style="font-size:1.2rem;">${day.hasWorkout ? '✅' : '⬜'}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      <div class="card">
        <h3>📋 برنامه ماهانه (خلاصه)</h3>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0.3rem;text-align:center;font-size:0.7rem;">
          ${(() => {
            const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
            const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay();
            let cells = [];
            for (let i = 0; i < firstDay; i++) cells.push('<div style="background:var(--bg);padding:0.3rem;border-radius:4px;"></div>');
            for (let d = 1; d <= daysInMonth; d++) {
              const date = new Date(new Date().getFullYear(), new Date().getMonth(), d);
              const has = workouts.some(w => new Date(w.date).toDateString() === date.toDateString());
              cells.push(`<div style="background:${has ? 'var(--primary)' : 'var(--bg)'};color:${has ? '#fff' : 'var(--text)'};padding:0.3rem;border-radius:4px;">${d}${has ? '✅' : ''}</div>`);
            }
            return cells.join('');
          })()}
        </div>
      </div>
      <div class="card">
        <h3>⏰ یادآوری‌های فعال</h3>
        <div style="margin-bottom:1rem;">
          <button class="btn" onclick="addReminder()">➕ تنظیم یادآوری جدید</button>
        </div>
        ${reminders.length === 0 ? '<p style="color:var(--text-secondary);">هیچ یادآوری فعالی وجود ندارد.</p>' : `
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${reminders.map(r => `
              <div style="display:flex;justify-content:space-between;padding:0.5rem;background:var(--bg);border-radius:8px;">
                <div>
                  <strong>${r.title}</strong><br>
                  <span style="font-size:0.8rem;color:var(--text-secondary);">${r.message} | ${new Date(r.time).toLocaleString('fa-IR')}</span>
                </div>
                <button onclick="removeReminder(${r.id})" style="background:transparent;border:none;color:#dc3545;cursor:pointer;">✕</button>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
  window.addReminder = function() {
    const title = prompt('عنوان یادآوری (مثلاً: تمرین امروز):');
    if (!title) return;
    const message = prompt('متن یادآوری:');
    if (!message) return;
    const dateInput = prompt('زمان (به صورت YYYY-MM-DD HH:MM، مثلاً 2026-06-26 20:00):');
    if (!dateInput) return;
    const time = new Date(dateInput.replace(' ', 'T'));
    if (isNaN(time.getTime())) { alert('زمان وارد شده نامعتبر است.'); return; }
    const repeat = confirm('آیا این یادآوری روزانه تکرار شود؟');
    reminderManager.addReminder(title, message, time, repeat);
    renderCalendar();
  };
  window.removeReminder = function(id) {
    if (confirm('آیا مطمئن هستید؟')) {
      reminderManager.removeReminder(id);
      renderCalendar();
    }
  };
}

function renderAdvancedStats() {
  const mgr = new WorkoutManager();
  const workouts = mgr.workouts;
  const monthlyVolume = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toLocaleDateString('fa-IR', { month: 'long', year: 'numeric' });
    monthlyVolume[key] = 0;
  }
  for (const w of workouts) {
    const d = new Date(w.date);
    const key = d.toLocaleDateString('fa-IR', { month: 'long', year: 'numeric' });
    if (monthlyVolume[key] !== undefined) {
      monthlyVolume[key] += mgr.calculateVolume(w.id);
    }
  }
  const monthLabels = Object.keys(monthlyVolume);
  const monthValues = Object.values(monthlyVolume);
  const totalVolume = new StatsDashboard().getTotalVolume();
  const estimatedCalories = Math.round(totalVolume * 0.1);
  main.innerHTML = `
    <div class="page active">
      <h2>📉 آمار پیشرفته</h2>
      <div class="grid-2">
        <div class="card">
          <h3>🔥 کالری سوزی تخمینی</h3>
          <p style="font-size:2rem;color:var(--primary);">${estimatedCalories.toLocaleString()} کالری</p>
          <small>بر اساس حجم کل تمرینات (تخمین)</small>
        </div>
        <div class="card">
          <h3>📊 حجم ماهانه</h3>
          <canvas id="monthlyChart" style="width:100%;height:200px;"></canvas>
        </div>
      </div>
      <div class="card">
        <h3>📈 روند پیشرفت</h3>
        <p>میانگین حجم هفتگی: <strong>${new StatsDashboard().getWeeklyAverage().toLocaleString()} kg</strong></p>
        <p>تعداد کل جلسات: <strong>${workouts.length}</strong></p>
      </div>
    </div>
  `;
  if (monthValues.some(v => v > 0)) {
    const canvas = document.getElementById('monthlyChart');
    setTimeout(() => drawLineChart(canvas, monthLabels, monthValues, '#e94560'), 100);
  }
}

// ========== صفحه تنظیمات (اصلاح شده با استفاده از THEMES) ==========
function renderSettings() {
  const currentTheme = document.documentElement.getAttribute('data-theme');

  main.innerHTML = `
    <div class="page active">
      <h2>⚙️ تنظیمات</h2>
      
      <div class="card">
        <h3>🎨 انتخاب تم رنگی</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:1rem;margin-top:1rem;">
          ${THEMES.map(t => `
            <div onclick="setTheme('${t.id}')" style="cursor:pointer;padding:0.5rem;border-radius:8px;text-align:center;background:${currentTheme === t.id ? 'var(--primary)' : 'var(--bg)'};border:2px solid ${currentTheme === t.id ? 'var(--primary)' : 'transparent'};transition:0.2s;">
              <div style="width:30px;height:30px;margin:0 auto;border-radius:50%;background:${t.isDark ? '#1a1a2e' : '#ffffff'};border:2px solid var(--text-secondary);"></div>
              <span style="font-size:0.8rem;color:${currentTheme === t.id ? '#fff' : 'var(--text)'};display:block;margin-top:0.3rem;">${t.icon} ${t.label}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>بکاپ</h3>
          <button class="btn" onclick="exportBackup()">📥 خروجی JSON</button>
        </div>
        <div class="card">
          <h3>بازیابی</h3>
          <input type="file" id="importFile" accept=".json" style="display:none;">
          <button class="btn" onclick="document.getElementById('importFile').click()">📤 وارد کردن JSON</button>
        </div>
        <div class="card">
          <h3>ریست</h3>
          <button class="btn" style="background:#dc3545;" onclick="resetApp()">🗑️ پاک کردن همه داده‌ها</button>
        </div>
      </div>
    </div>
  `;

  window.setTheme = function(themeId) {
    applyTheme(themeId);
    renderSettings(); // رفرش صفحه برای نمایش انتخاب جدید
  };
}

// ---------- توابع سراسری ----------
window.exportBackup = function() {
  const data = {
    workouts: Storage.get('workouts', []),
    progress: Storage.get('progress', []),
    dailyMeals: Storage.get('dailyMeals', []),
    reminders: Storage.get('reminders', []),
    theme: Storage.get('theme', 'dark-blue'),
    selectedDiet: Storage.get('selectedDiet', 'maintain'),
    userProfile: Storage.get('userProfile', {}),
    exportDate: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fitplus-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

window.resetApp = function() {
  if (confirm('آیا مطمئن هستید؟ تمام داده‌ها پاک می‌شوند!')) {
    Storage.clear();
    window.location.reload();
  }
};

document.addEventListener('change', (e) => {
  if (e.target.id === 'importFile') {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.workouts) Storage.set('workouts', data.workouts);
        if (data.progress) Storage.set('progress', data.progress);
        if (data.dailyMeals) Storage.set('dailyMeals', data.dailyMeals);
        if (data.reminders) Storage.set('reminders', data.reminders);
        if (data.theme) Storage.set('theme', data.theme);
        if (data.selectedDiet) Storage.set('selectedDiet', data.selectedDiet);
        if (data.userProfile) Storage.set('userProfile', data.userProfile);
        alert('بازیابی با موفقیت انجام شد. صفحه رفرش می‌شود.');
        window.location.reload();
      } catch {
        alert('فایل نامعتبر است.');
      }
    };
    reader.readAsText(file);
  }
});

// ---------- شروع برنامه ----------
navigate('dashboard');