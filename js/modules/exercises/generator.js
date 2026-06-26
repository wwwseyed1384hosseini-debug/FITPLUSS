// js/modules/exercises/generator.js
import { Storage } from '../../core/storage.js';

// الگوهای پیشرفته برای رشته‌های مختلف
const patterns = {
  // ========== بدنسازی (گسترش‌یافته) ==========
  bodybuilding: {
    primary: [
      'سینه', 'پشت', 'پاها', 'سرشانه', 'جلو بازو', 'پشت بازو', 
      'شکم', 'ساق', 'ساعد', 'باسن'
    ],
    moves: [
      'پرس سینه هالتر', 'پرس سینه دمبل', 'پرس سینه دستگاه', 
      'فلای دمبل', 'فلای سیم‌کش', 'کراس‌اور',
      'اسکوات هالتر', 'اسکوات دمبل', 'اسکوات دستگاه', 'پرس پا',
      'ددلیفت معمولی', 'ددلیفت رومانیایی', 'ددلیفت سومو',
      'لانج جلو', 'لانج عقب', 'لانج جانبی',
      'جلو بازو هالتر', 'جلو بازو دمبل', 'جلو بازو متمرکز', 'چکشی',
      'پشت بازو اکستنشن', 'پشت بازو پرس سینه', 'دیپ',
      'پرس سرشانه هالتر', 'پرس سرشانه دمبل', 'جلو سرشانه', 'جانبی سرشانه', 'پشت سرشانه',
      'بارفیکس', 'لات‌پول‌داون', 'باربل رو', 'سیم‌کش زیربغل',
      'کول', 'ساق پرس', 'ساق ایستاده',
      'کرانچ', 'پلانک', 'لگ رایز', 'دوچرخه', 'فیلیپس', 'تاتا',
      'هیپ تراست', 'پول‌آور', 'پلانک جانبی'
    ],
    equipment: ['هالتر', 'دمبل', 'دستگاه', 'سیم‌کش', 'وزن بدن', 'کش'],
    levels: ['مبتدی', 'متوسط', 'پیشرفته'],
    difficulty: [1, 2, 3, 4, 5]
  },

  // ========== کالیستنیکس ==========
  calisthenics: {
    primary: ['شنا', 'بارفیکس', 'پاها', 'هسته'],
    moves: ['Push-Up', 'Pull-Up', 'L-Sit', 'Planche', 'Front Lever', 'Back Lever', 'Human Flag', 'Muscle Up', 'Handstand', 'Dragon Flag', 'Pistol Squat', 'Nordic Curl'],
    equipment: ['وزن بدن', 'نوار کش', 'حلقه'],
    levels: ['مبتدی', 'متوسط', 'پیشرفته', 'Elite'],
    difficulty: [2, 3, 4, 5]
  },

  // ========== یوگا ==========
  yoga: {
    primary: ['تعادل', 'انعطاف‌پذیری', 'قدرت', 'مدیتیشن'],
    moves: ['Adho Mukha Svanasana', 'Uttanasana', 'Tadasana', 'Virabhadrasana', 'Trikonasana', 'Bhujangasana', 'Sarvangasana', 'Sirsasana', 'Padmasana'],
    equipment: ['زمین', 'بلوک یوگا'],
    levels: ['مبتدی', 'متوسط', 'پیشرفته'],
    difficulty: [1, 2, 3, 4]
  },

  // ========== فوتبال ==========
  football: {
    primary: ['تکنیک', 'پاس', 'شوت', 'کنترل', 'دریبل', 'چابکی', 'سرعت', 'استقامت'],
    moves: ['پاس کوتاه', 'پاس بلند', 'شوت از راه دور', 'شوت داخل محوطه', 'کنترل سینه', 'کنترل پا', 'دریبل مارپیچ', 'دریبل سرعت', 'تکنیک پنالتی'],
    equipment: ['توپ', 'مخروط', 'نردبان چابکی'],
    levels: ['مبتدی', 'متوسط', 'حرفه‌ای'],
    difficulty: [1, 2, 3, 4, 5]
  }
};

// توابع کمکی تولید متن
function generateDescription(move, primary, level) {
  return `تمرین ${move} برای عضلات ${primary} با سطح ${level}. این حرکت یکی از موثرترین تمرینات برای تقویت و رشد عضلات هدف است.`;
}
function generateMistakes(move) {
  return `اشتباهات رایج: عدم کنترل حرکت، استفاده از وزنه سنگین‌تر از حد توان، و عدم توجه به فرم صحیح.`;
}
function generateTips(move) {
  return `نکات مربی: تمرکز بر انقباض عضلات در نقطه اوج حرکت، تنفس صحیح، و حفظ ثبات بدن.`;
}
function generateSafety(move) {
  return `هشدار: قبل از شروع با وزنه‌های سنگین، حتماً بدن خود را گرم کنید. در صورت وجود آسیب، با پزشک مشورت کنید.`;
}

// تابع اصلی تولید انبوه
export function generateMassiveDatabase() {
  const db = {};
  
  for (const [sport, config] of Object.entries(patterns)) {
    db[sport] = [];
    let idCounter = 1;

    for (const primary of config.primary) {
      for (const move of config.moves) {
        for (const level of config.levels) {
          for (const eq of config.equipment) {
            // فیلتر منطقی: برخی ترکیب‌ها حذف می‌شوند (برای واقع‌گرایی)
            // اما برای سادگی و افزایش حجم، همه ترکیب‌ها تولید می‌شوند
            const exercise = {
              id: `${sport.substring(0, 3)}-${String(idCounter++).padStart(4, '0')}`,
              nameFa: `${move} (${primary}) - ${level}`,
              nameEn: `${move} ${primary} - ${level}`,
              primaryMuscle: primary,
              secondaryMuscles: [primary + ' کمکی', 'عضله ثبات‌دهنده'],
              level: level,
              type: 'مرکب',
              equipment: [eq],
              alternatives: [`${move} با ${eq === 'هالتر' ? 'دمبل' : 'هالتر'}`],
              difficulty: config.difficulty[Math.floor(Math.random() * config.difficulty.length)],
              description: generateDescription(move, primary, level),
              commonMistakes: generateMistakes(move),
              coachTips: generateTips(move),
              safetyWarnings: generateSafety(move),
              sets: Math.floor(Math.random() * 3) + 3, // 3-5 ست
              reps: Math.floor(Math.random() * 6) + 8, // 8-13 تکرار
              rest: Math.floor(Math.random() * 30) + 60, // 60-90 ثانیه
              video: 'https://www.youtube.com/embed/placeholder',
              image: 'placeholder.jpg',
              gif: 'placeholder.gif'
            };
            db[sport].push(exercise);
          }
        }
      }
    }
  }

  // ذخیره در LocalStorage برای دسترسی سریع
  Storage.set('fullExerciseDB', db);
  console.log(`✅ دیتابیس با موفقیت تولید شد. تعداد کل حرکات بدنسازی: ${db.bodybuilding.length} | کل حرکات: ${Object.values(db).reduce((sum, arr) => sum + arr.length, 0)}`);
  return db;
}

// تابع برای لود کردن دیتابیس
export function loadDatabase() {
  let db = Storage.get('fullExerciseDB');
  if (!db || Object.keys(db).length === 0) {
    db = generateMassiveDatabase();
  }
  return db;
}