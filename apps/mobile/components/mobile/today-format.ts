import type { InspectorTodayTask } from '@libs/shared';

export function formatLocalDate(value: string, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

// 稿品牌行的日期：门店时区，「M月D日 周X」（首片帧 509:793 实例 509:794）。
export function formatBrandDate(value: string, timezone: string) {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  return `${values.month}月${values.day}日 ${values.weekday}`;
}
export function formatLocalTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function formatReworkDeadline(dueAt: string, timezone: string) {
  const deadline = new Date(Date.parse(dueAt) + 60 * 60 * 1000).toISOString();
  return formatLocalTime(deadline, timezone);
}

export function formatTimeWindow(task: InspectorTodayTask, timezone: string) {
  const starts = formatLocalTime(task.startsAt, timezone);
  const ends = formatLocalTime(task.dueAt, timezone);
  const crossesMidnight =
    formatLocalDate(task.startsAt, timezone) !==
    formatLocalDate(task.dueAt, timezone);
  return `${starts}–${crossesMidnight ? '次日 ' : ''}${ends}`;
}

// 稿空态副行的日期：门店时区，「M月D日」（首片空帧 510:585）。
export function formatMonthDay(value: string, timezone: string) {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  return `${values.month}月${values.day}日`;
}

// 品牌行日期优先用 today 接口给的「今天」（tasks[].taskDate，门店时区已折算）。
// 纯日期串直接取月日与星期，不再经过设备时钟，避免演示日与设备日不一致。
export function formatTaskDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][
    new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  ];
  return `${month}月${day}日 周${weekday}`;
}
