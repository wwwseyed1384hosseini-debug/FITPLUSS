// js/modules/nutrition/foodDB.js

export const foodDB = {
  // غذاهای ایرانی (قبلی)
  persian: [
    { id: 'ir-001', name: 'چلو کباب (یک وعده)', calories: 550, protein: 35, carbs: 60, fat: 18 },
    { id: 'ir-002', name: 'جوجه کباب (یک وعده)', calories: 480, protein: 40, carbs: 15, fat: 22 },
    { id: 'ir-003', name: 'کوبیده (دو سیخ)', calories: 450, protein: 30, carbs: 10, fat: 28 },
    { id: 'ir-004', name: 'خورشت قورمه سبزی', calories: 420, protein: 25, carbs: 35, fat: 20 },
    { id: 'ir-005', name: 'خورشت فسنجان', calories: 520, protein: 28, carbs: 30, fat: 32 },
    { id: 'ir-006', name: 'ته چین مرغ', calories: 350, protein: 22, carbs: 40, fat: 12 },
    { id: 'ir-007', name: 'کشک بادمجان', calories: 300, protein: 10, carbs: 25, fat: 18 },
    { id: 'ir-008', name: 'عدسی (یک کاسه)', calories: 220, protein: 15, carbs: 35, fat: 4 },
    { id: 'ir-009', name: 'آبگوشت (یک کاسه)', calories: 400, protein: 25, carbs: 30, fat: 18 },
    { id: 'ir-010', name: 'نون بربری (یک تکه)', calories: 180, protein: 6, carbs: 36, fat: 2 },
    { id: 'ir-011', name: 'نون سنگک (یک تکه)', calories: 160, protein: 5, carbs: 32, fat: 1.5 },
    { id: 'ir-012', name: 'چای شیرین (یک لیوان)', calories: 70, protein: 1, carbs: 15, fat: 0 },
    { id: 'ir-013', name: 'دوقلو شیرینی (یک عدد)', calories: 90, protein: 2, carbs: 12, fat: 4 }
  ],
  // غذاهای خارجی (قبلی)
  general: [
    { id: 'gn-001', name: 'سینه مرغ کبابی (۱۰۰ گرم)', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { id: 'gn-002', name: 'تخم‌مرغ آب‌پز (یک عدد)', calories: 78, protein: 6, carbs: 0.6, fat: 5 },
    { id: 'gn-003', name: 'برنج سفید پخته (۱۰۰ گرم)', calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
    { id: 'gn-004', name: 'ماکارونی پخته (۱۰۰ گرم)', calories: 131, protein: 5, carbs: 25, fat: 1 },
    { id: 'gn-005', name: 'سیب زمینی آب‌پز (۱۰۰ گرم)', calories: 87, protein: 2, carbs: 20, fat: 0.1 },
    { id: 'gn-006', name: 'ماهی سالمون کبابی (۱۰۰ گرم)', calories: 206, protein: 22, carbs: 0, fat: 13 },
    { id: 'gn-007', name: 'آووکادو (نصف)', calories: 160, protein: 2, carbs: 8.5, fat: 14.7 },
    { id: 'gn-008', name: 'توت فرنگی (۱۰۰ گرم)', calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3 },
    { id: 'gn-009', name: 'ماست یونانی (۲۰۰ گرم)', calories: 130, protein: 20, carbs: 8, fat: 2.5 },
    { id: 'gn-010', name: 'پودر پروتئین ویل (یک پیمانه)', calories: 120, protein: 25, carbs: 5, fat: 1 }
  ],
  // --- جدید: محصولات بسته‌بندی‌شده برای بارکد خوان ---
  packaged: [
    { id: 'pk-001', barcode: '6260001234567', name: 'شیر پاستوریزه (یک لیوان ۲۵۰ میلی‌لیتر)', calories: 125, protein: 8, carbs: 12, fat: 5 },
    { id: 'pk-002', barcode: '6260007654321', name: 'ماست کم‌چرب (یک کاسه ۲۰۰ گرم)', calories: 110, protein: 9, carbs: 10, fat: 3.5 },
    { id: 'pk-003', barcode: '6260001112223', name: 'پنیر سفید (۱۰۰ گرم)', calories: 230, protein: 16, carbs: 3, fat: 17 },
    { id: 'pk-004', barcode: '6260004445556', name: 'نان تافتون (یک تکه ۱۰۰ گرم)', calories: 280, protein: 8, carbs: 56, fat: 2 },
    { id: 'pk-005', barcode: '6260007778889', name: 'کنسرو تن ماهی (۱۰۰ گرم)', calories: 180, protein: 26, carbs: 0, fat: 8 },
    { id: 'pk-006', barcode: '6260009990001', name: 'سس کچاپ (یک قاشق غذاخوری ۲۰ گرم)', calories: 20, protein: 0.5, carbs: 5, fat: 0 }
  ]
};

// مپ بارکد برای جستجوی سریع
export const barcodeMap = (() => {
  const map = {};
  for (const item of foodDB.packaged) {
    map[item.barcode] = item;
  }
  return map;
})();

// تابع جستجوی ترکیبی
export function searchFoods(query) {
  query = query.trim().toLowerCase();
  if (!query) return [];
  const allFoods = [...foodDB.persian, ...foodDB.general, ...foodDB.packaged];
  return allFoods.filter(f => f.name.toLowerCase().includes(query));
}

// تابع جستجو بر اساس بارکد
export function findByBarcode(barcode) {
  return barcodeMap[barcode] || null;
}