/****************************************************
 * API — ให้หน้าเว็บบน GitHub Pages เรียกใช้ข้อมูลในชีต
 * ป้องกันด้วยรหัสผ่าน (API_TOKEN) ที่เก็บใน Script properties
 ****************************************************/

// คำสั่งที่อนุญาตให้เรียกจากหน้าเว็บเท่านั้น (คำสั่งอื่นเรียกไม่ได้)
const API_ALLOWED = [
  'getInitialData', 'saveTransaction', 'deleteTransaction',
  'saveBudget', 'saveDailyBudget', 'getDailyBudgetSummary',
  'getMonthlyAnalytics', 'getSixMonthSummary', 'getDailyExpenseHistory',
  'getGoals', 'saveGoal', 'addToGoal', 'deleteGoal',
  'getInsurance', 'addInsuranceSaving', 'markInsurancePaid', 'setInsurancePaidYears'
];

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');

    if (!expected) {
      return apiJson_({ ok: false, error: 'ยังไม่ได้ตั้งค่า API_TOKEN ใน Script properties' });
    }

    if (!apiSafeEqual_(String(req.token || ''), expected)) {
      Utilities.sleep(800); // หน่วงเวลาเพื่อกันการเดารหัสผ่าน
      return apiJson_({ ok: false, error: 'UNAUTHORIZED' });
    }

    const name = String(req.action || '');
    if (API_ALLOWED.indexOf(name) < 0) {
      return apiJson_({ ok: false, error: 'ไม่รู้จักคำสั่ง: ' + name });
    }

    const fn = globalThis[name];
    if (typeof fn !== 'function') {
      throw new Error('ไม่พบฟังก์ชัน ' + name + ' ในโปรเจกต์');
    }

    const args = Array.isArray(req.args) ? req.args : [];
    return apiJson_({ ok: true, data: fn.apply(null, args) });

  } catch (err) {
    return apiJson_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function apiJson_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function apiSafeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
