import type { TaskReview } from '@libs/shared';
import { calculateInspectionScore } from '@libs/shared';
import { makeItem, makeTask } from '@/components/gallery/fixtures';

// 落地页演示数据：检查项取自快捷配置「咖啡店」模板，分数与整单结论按系统规则计算。
// 不连 API，不代表任何真实商家。

type DemoItem = {
  title: string;
  critical: boolean;
  minPhotoCount: number;
  acceptanceCriteria: string;
  result: TaskReview['items'][number]['result'];
  selfAssessment: 'pass' | 'fail';
  uploadedAt: string;
  uploadedByName: string;
  aiReason: string;
};

const coffeeItems: DemoItem[] = [
  {
    title: '咖啡操作台与器具',
    critical: true,
    minPhotoCount: 2,
    acceptanceCriteria:
      '操作台无明显污渍、积水和残渣，咖啡器具清洁并分类摆放。',
    result: 'pass',
    selfAssessment: 'pass',
    uploadedAt: '2026-12-03T00:42:00.000Z',
    uploadedByName: '陈晓',
    aiReason: '两张照片覆盖操作台与器具区，台面干燥无残渣，器具分区摆放。',
  },
  {
    title: '原料存放',
    critical: true,
    minPhotoCount: 1,
    acceptanceCriteria: '原料容器加盖，标签清晰，食品与清洁用品分开存放。',
    result: 'pass',
    selfAssessment: 'pass',
    uploadedAt: '2026-12-03T00:47:00.000Z',
    uploadedByName: '陈晓',
    aiReason: '原料容器均已加盖，标签可读，清洁用品放在下层独立区域。',
  },
  {
    title: '客区与取餐区',
    critical: false,
    minPhotoCount: 1,
    acceptanceCriteria: '桌面和取餐台无垃圾、明显污渍，通道无堆物。',
    result: 'pass',
    selfAssessment: 'pass',
    uploadedAt: '2026-12-03T01:05:00.000Z',
    uploadedByName: '周宁',
    aiReason: '重拍后取餐台已清空，通道无纸箱堆放。',
  },
];

export const demoTask: TaskReview = makeTask({
  id: 'landing-task',
  name: '早班开店巡检',
  templateName: '咖啡店巡检模板',
  status: 'submitted',
  inspectionStatus: 'passed',
  decidedAt: '2026-12-03T02:00:00.000Z',
  score: calculateInspectionScore(coffeeItems.map((item) => item.result)),
  site: {
    id: 'landing-site',
    code: 'DM-001',
    name: '示例咖啡 · 南山店',
    active: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  items: coffeeItems.map((item, index) =>
    makeItem(index + 1, item.title, {
      critical: item.critical,
      minPhotoCount: item.minPhotoCount,
      acceptanceCriteria: item.acceptanceCriteria,
      result: item.result,
      selfAssessment: item.selfAssessment,
      uploadedAt: item.uploadedAt,
      uploadedByName: item.uploadedByName,
      aiReviewStatus: 'completed',
      aiReason: item.aiReason,
      evidence: [],
    }),
  ),
});

export const demoItems = coffeeItems;

/** 店长手机端今日任务，时间按门店当地时间书写。 */
export const demoToday = [
  {
    name: '早班开店巡检',
    template: '咖啡店巡检模板',
    window: '07:30–09:00',
    status: '已完成',
  },
  {
    name: '午高峰前检查',
    template: '咖啡店巡检模板',
    window: '11:00–11:30',
    status: '进行中',
  },
  {
    name: '闭店巡检',
    template: '咖啡店巡检模板',
    window: '21:30–22:30',
    status: '未开始',
  },
] as const;

/** AI 审核的三种结论，每条一张单据。 */
export const demoVerdicts = [
  {
    result: 'pass' as const,
    label: '通过',
    title: '咖啡操作台与器具',
    self: '自评合格',
    reason: '两张照片覆盖操作台与器具区，台面干燥无残渣，器具分区摆放。',
    note: '直接生效，计入分数。',
  },
  {
    result: 'rework' as const,
    label: '打回',
    title: '客区与取餐区',
    self: '自评合格',
    reason: '取餐台右侧有两个未拆的纸箱挡住通道，请清走后重拍。',
    note: '截止前可重传，截止后还有 1 小时宽限。',
  },
  {
    result: 'fail' as const,
    label: '属实不合格',
    title: '冷藏柜',
    self: '自评不合格',
    reason: '照片可见冷藏柜门封条破损，与店长自评一致，判为属实不合格。',
    note: '不再反复打回，通知管理员跟进维修。',
  },
];

/** 看板门店表：完成率 = 截止前交齐 ÷ 应完成；分数为本周已判定任务平均分。 */
const rawSites = [
  {
    name: '南山科技园店',
    due: 21,
    onTime: 21,
    overdue: 0,
    selfCheck: 96,
    score: 94,
  },
  {
    name: '福田会展店',
    due: 21,
    onTime: 20,
    overdue: 1,
    selfCheck: 91,
    score: 88,
  },
  {
    name: '宝安壹方店',
    due: 21,
    onTime: 18,
    overdue: 3,
    selfCheck: 78,
    score: 79,
  },
  {
    name: '龙华红山店',
    due: 14,
    onTime: 14,
    overdue: 0,
    selfCheck: 93,
    score: 91,
  },
  {
    name: '罗湖万象店',
    due: 21,
    onTime: 16,
    overdue: 5,
    selfCheck: 72,
    score: 67,
  },
];

export const demoSites = rawSites.map((site) => ({
  ...site,
  completion: Math.round((site.onTime / site.due) * 100),
}));

export const demoTotals = (() => {
  const due = rawSites.reduce((sum, site) => sum + site.due, 0);
  const onTime = rawSites.reduce((sum, site) => sum + site.onTime, 0);
  const overdue = rawSites.reduce((sum, site) => sum + site.overdue, 0);
  return { due, onTime, overdue, completion: Math.round((onTime / due) * 100) };
})();
