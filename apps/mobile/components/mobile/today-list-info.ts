import { useEffect, useState } from 'react';
import type { InspectorTodayTask, TodayResponse } from '@libs/shared';
import { api } from '../../lib/api';

export type TodayListInfo = {
  scoreFor: (task: InspectorTodayTask) => number | null;
};

// 首片列表副行的分数：today 响应只有任务四态，没有整单分数。用既有只读端点
// GET /inspector/inspections 补齐（按 taskDate+name 配今日任务），不改接口。
// 打回条目名另由主卡焦点任务详情提供（见 today-chat-entry），不在此取。
// 请求失败时副行回落模板名，不阻断页面。
export function useTodayListInfo(today: TodayResponse | null): TodayListInfo {
  const [scores, setScores] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    if (!today) {
      setScores(new Map());
      return;
    }
    let active = true;
    void (async () => {
      try {
        const records = await api.inspectorRecords(undefined, 50);
        if (!active) return;
        const map = new Map<string, number>();
        for (const record of records.items) {
          if (record.score != null && record.taskDate) {
            map.set(`${record.taskDate}|${record.name}`, record.score);
          }
        }
        setScores(map);
      } catch {
        if (active) setScores(new Map());
      }
    })();
    return () => {
      active = false;
    };
  }, [today]);
  return {
    scoreFor: (task) => scores.get(`${task.taskDate}|${task.name}`) ?? null,
  };
}
