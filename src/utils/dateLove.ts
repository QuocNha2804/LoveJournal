import { LoveDuration, MilestoneInfo } from '@/types/journal';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const parts = iso.split('-').map((p) => Number(p));
  if (parts.length === 3 && !parts.some((n) => Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
  }
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateVN(isoDate?: string): string {
  if (!isoDate) return '';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export function calculateLoveDuration(startDate: string, now: Date = new Date()): LoveDuration {
  const start = parseISODate(startDate);
  const diffMs = Math.max(0, now.getTime() - start.getTime());

  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let remainingDays = now.getDate() - start.getDate();

  if (remainingDays < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    remainingDays += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) {
    years = 0;
    months = 0;
    remainingDays = 0;
  }

  return { totalDays, hours, minutes, years, months, remainingDays };
}

const MILESTONE_DEFS = [
  { id: 'm100', days: 100, labelVi: '100 ngày', labelEn: '100 Days', icon: '🌸' },
  { id: 'm200', days: 200, labelVi: '200 ngày', labelEn: '200 Days', icon: '🌷' },
  { id: 'm300', days: 300, labelVi: '300 ngày', labelEn: '300 Days', icon: '💌' },
  { id: 'y1', days: 365, labelVi: '1 năm yêu nhau', labelEn: '1st Anniversary', icon: '🎂' },
  { id: 'm500', days: 500, labelVi: '500 ngày', labelEn: '500 Days', icon: '💖' },
  { id: 'y2', days: 730, labelVi: '2 năm yêu nhau', labelEn: '2nd Anniversary', icon: '🥂' },
  { id: 'm1000', days: 1000, labelVi: '1000 ngày', labelEn: '1000 Days', icon: '💍' },
  { id: 'y3', days: 1095, labelVi: '3 năm yêu nhau', labelEn: '3rd Anniversary', icon: '🌹' },
  { id: 'y5', days: 1825, labelVi: '5 năm yêu nhau', labelEn: '5th Anniversary', icon: '✨' },
  { id: 'y10', days: 3650, labelVi: '10 năm yêu nhau', labelEn: '10th Anniversary', icon: '👑' },
];

export function getMilestones(
  startDate: string,
  now: Date = new Date()
): {
  milestones: MilestoneInfo[];
  nextMilestone: MilestoneInfo;
  progress: number;
  currentDays: number;
} {
  const start = parseISODate(startDate);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentDays = Math.max(
    0,
    Math.floor((todayMidnight.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );

  const milestones: MilestoneInfo[] = MILESTONE_DEFS.map((def) => {
    const target = new Date(start.getTime() + def.days * 24 * 60 * 60 * 1000);
    const daysRemaining = def.days - currentDays;
    return {
      id: def.id,
      labelVi: def.labelVi,
      labelEn: def.labelEn,
      days: def.days,
      targetDate: formatDateISO(target),
      daysRemaining,
      achieved: currentDays >= def.days,
      icon: def.icon,
    };
  });

  const nextIdx = milestones.findIndex((m) => !m.achieved);
  const nextMilestone = nextIdx >= 0 ? milestones[nextIdx] : milestones[milestones.length - 1];
  const prevDays = nextIdx > 0 ? milestones[nextIdx - 1].days : 0;
  const span = Math.max(1, nextMilestone.days - prevDays);
  const progress =
    nextIdx >= 0 ? Math.min(1, Math.max(0, (currentDays - prevDays) / span)) : 1;

  return { milestones, nextMilestone, progress, currentDays };
}

export function generateId(prefix = 'lj'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
