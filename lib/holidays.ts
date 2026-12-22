// 日本の祝日を現行の祝日法のルールで計算する（2022年以降に対応。法改正や特例があれば要更新）

const FIXED = new Set(["1/1", "2/11", "2/23", "4/29", "5/3", "5/4", "5/5", "8/11", "11/3", "11/23"]);

// 月 → 第何月曜日か（成人の日、海の日、敬老の日、スポーツの日）
const NTH_MONDAY: Record<number, number> = { 1: 2, 7: 3, 9: 3, 10: 2 };

// 春分・秋分の日の近似式（1980〜2099年に有効）
function equinoxDay(year: number, base: number): number {
  const n = year - 1980;
  return Math.floor(base + 0.242194 * n - Math.floor(n / 4));
}

function isNationalHoliday(date: Date): boolean {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
  if (FIXED.has(`${m}/${d}`)) return true;
  if (date.getDay() === 1 && NTH_MONDAY[m] === Math.ceil(d / 7)) return true;
  if (m === 3) return d === equinoxDay(y, 20.8431);
  if (m === 9) return d === equinoxDay(y, 23.2488);
  return false;
}

function shift(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isHoliday(date: Date): boolean {
  if (isNationalHoliday(date)) return true;

  // 国民の休日: 前後を祝日に挟まれた日
  if (isNationalHoliday(shift(date, -1)) && isNationalHoliday(shift(date, 1))) return true;

  // 振替休日: 日曜の祝日のあと、最初の祝日でない日
  for (let prev = shift(date, -1); isNationalHoliday(prev); prev = shift(prev, -1)) {
    if (prev.getDay() === 0) return true;
  }
  return false;
}
