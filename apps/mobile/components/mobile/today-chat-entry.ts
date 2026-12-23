import { useEffect, useState } from 'react';
import type { InspectorTodayTask } from '@libs/shared';
import { api } from '../../lib/api';

const reworkGracePeriod = 60 * 60 * 1000;

export type TodayReworkNotice = {
  taskId: string;
  itemTitle: string;
  dueAt: string;
  deadlineAt: number;
};

export type TodayChatEntry = {
  inspectionId: string | null;
  count: number;
  reworkItemTitle: string | null;
  reworkNotice: TodayReworkNotice | null;
};

// 首片主卡「巡检沟通」入口：today 响应只含任务四态，不含 inspectionId 与消息数。
// 用既有 GET /inspector/tasks/:taskId 取 inspectionId、GET /inspections/:id/messages 取条数，
// 不改接口；任务尚无巡检单或请求失败时隐藏入口。
export function useTodayChatEntry(
  featuredTask: InspectorTodayTask | null,
  tasks: InspectorTodayTask[],
): TodayChatEntry {
  const [entry, setEntry] = useState<TodayChatEntry>({
    inspectionId: null,
    count: 0,
    reworkItemTitle: null,
    reworkNotice: null,
  });
  useEffect(() => {
    if (!featuredTask && tasks.length === 0) {
      setEntry((current) =>
        current.inspectionId || current.count || current.reworkItemTitle || current.reworkNotice
          ? { inspectionId: null, count: 0, reworkItemTitle: null, reworkNotice: null }
          : current,
      );
      return;
    }
    let active = true;
    void (async () => {
      const now = Date.now();
      const tasksToRead = tasks.filter((task) =>
        task.status !== 'not_started' &&
        Date.parse(task.dueAt) + reworkGracePeriod > now,
      );
      if (featuredTask && !tasksToRead.some((task) => task.id === featuredTask.id)) {
        tasksToRead.push(featuredTask);
      }
      const details = await Promise.all(
        tasksToRead.map(async (task) => {
          try {
            return { task, detail: await api.inspectorTask(task.id) };
          } catch {
            return { task, detail: null };
          }
        }),
      );
      if (!active) return;

      const featuredDetail = featuredTask
        ? details.find((entry) => entry.task.id === featuredTask.id)?.detail ?? null
        : null;
      const reworkItemTitle =
        featuredDetail?.items.find((item) => item.result === 'rework')?.title ?? null;
      const reworkCandidates = details.flatMap(({ task, detail }) => {
        const deadlineAt = Date.parse(task.dueAt) + reworkGracePeriod;
        if (!detail || deadlineAt <= now) return [];
        return detail.items
          .filter((item) => item.result === 'rework')
          .map((item) => ({ task, item, deadlineAt }));
      });
      reworkCandidates.sort((left, right) => {
        const leftIsFeatured = left.task.id === featuredTask?.id;
        const rightIsFeatured = right.task.id === featuredTask?.id;
        if (leftIsFeatured !== rightIsFeatured) return leftIsFeatured ? -1 : 1;
        return left.deadlineAt - right.deadlineAt ||
          Date.parse(left.task.startsAt) - Date.parse(right.task.startsAt) ||
          left.item.position - right.item.position;
      });
      const selectedRework = reworkCandidates[0];
      const reworkNotice = selectedRework
        ? {
            taskId: selectedRework.task.id,
            itemTitle: selectedRework.item.title,
            dueAt: selectedRework.task.dueAt,
            deadlineAt: selectedRework.deadlineAt,
          }
        : null;

      let inspectionId = featuredDetail?.inspectionId ?? null;
      let count = 0;
      if (inspectionId) {
        try {
          const response = await api.chatMessages(inspectionId);
          if (!active) return;
          count = response.messages.length;
        } catch {
          inspectionId = null;
        }
      }
      if (active) setEntry({ inspectionId, count, reworkItemTitle, reworkNotice });
    })();
    return () => {
      active = false;
    };
  }, [featuredTask, tasks]);

  useEffect(() => {
    if (!entry.reworkNotice) return;
    const remaining = entry.reworkNotice.deadlineAt - Date.now();
    if (remaining <= 0) {
      setEntry((current) => ({ ...current, reworkNotice: null }));
      return;
    }
    const timeout = setTimeout(() => {
      setEntry((current) => ({ ...current, reworkNotice: null }));
    }, remaining);
    return () => clearTimeout(timeout);
  }, [entry.reworkNotice]);

  return entry;
}
