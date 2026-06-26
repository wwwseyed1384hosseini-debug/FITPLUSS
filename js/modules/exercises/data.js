export const exerciseDB = {
  bodybuilding: [
    {
      id: 'bb-001',
      nameFa: 'پرس سینه هالتر',
      nameEn: 'Barbell Bench Press',
      primaryMuscle: 'سینه بزرگ',
      secondaryMuscles: ['سه‌سر بازو', 'سرشانه قدامی'],
      level: 'مبتدی',
      type: 'مرکب',
      equipment: ['هالتر', 'نیمکت'],
      alternatives: ['پرس دمبل', 'پرس دستگاه'],
      difficulty: 3,
      description: 'روی نیمکت دراز بکشید، هالتر را با دست‌های کمی بازتر از عرض شانه بگیرید. به آرامی پایین بیاورید و سپس فشار دهید.',
      commonMistakes: 'قوز کردن کمر، بالا بردن بیش از حد آرنج',
      coachTips: 'تخته شانه‌ها را عقب نگه دارید و عضلات شکم را منقبض کنید.',
      safetyWarnings: 'حتماً از ضامن استفاده کنید.',
      sets: 4,
      reps: 8,
      rest: 90,
      video: 'https://www.youtube.com/embed/placeholder',
      image: 'placeholder.jpg',
      gif: 'placeholder.gif'
    },
    // ... ۱۹ حرکت دیگر (اسکوات، ددلیفت، جلو بازو، زیربغل، سرشانه، شکم، ساق، و ...)
  ],
  calisthenics: [
    { id: 'cl-001', nameFa: 'شنای سوئدی', nameEn: 'Push-up', /* ... */ }
  ],
  // رشته‌های دیگر (پاورلیفتینگ، کراس‌فیت، یوگا، فوتبال و ...) با همین ساختار
};

// تابع کمکی برای جستجو
export function searchExercises(query, sport = null) {
  let results = [];
  const sports = sport ? [sport] : Object.keys(exerciseDB);
  for (const s of sports) {
    const filtered = exerciseDB[s].filter(ex => 
      ex.nameFa.includes(query) || ex.nameEn.toLowerCase().includes(query.toLowerCase())
    );
    results = results.concat(filtered.map(ex => ({ ...ex, sport: s })));
  }
  return results;
}