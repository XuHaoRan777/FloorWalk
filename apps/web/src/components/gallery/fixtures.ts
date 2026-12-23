import type { ChatMessage, TaskReview } from '@libs/shared';

/** 对照页页内静态数据：不连 API，不依赖演示库。 */
const stamp = '2026-12-01T09:24:00.000Z';

export const photoPlaceholder =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">' +
      '<rect width="320" height="180" fill="#F0F0F0"/>' +
      '<rect x="24" y="96" width="272" height="60" fill="#D9D9D9"/>' +
      '<rect x="24" y="36" width="120" height="48" fill="#BFBFBF"/>' +
      '<circle cx="248" cy="60" r="22" fill="#BFBFBF"/>' +
      '</svg>',
  );

type ItemOverrides = Partial<TaskReview['items'][number]>;

export function makeItem(
  position: number,
  title: string,
  overrides: ItemOverrides = {},
): TaskReview['items'][number] {
  return {
    id: `item-${position}`,
    inspectionId: 'inspection-1',
    position,
    title,
    minPhotoCount: 1,
    acceptanceCriteria: '温度标签清晰可读，柜内温度不高于 8℃。',
    critical: false,
    result: 'pending',
    note: null,
    createdAt: stamp,
    selfAssessment: 'pass',
    firstSelfAssessment: 'pass',
    firstResult: null,
    uploadedById: 'user-1',
    uploadedByName: '陈立',
    uploadedAt: stamp,
    incomplete: false,
    manuallyDecidedAfterCompletion: false,
    aiReviewStatus: 'manual',
    aiReason: '照片偏暗，温度标签不可读，建议人工复核。',
    lastReworkReason: null,
    evidence: [
      {
        id: `evidence-${position}`,
        inspectionItemId: `item-${position}`,
        storageKey: 'demo.jpg',
        mime: 'image/jpeg',
        size: 1024,
        createdAt: stamp,
      },
    ],
    ...overrides,
  };
}

export function makeTask(
  overrides: Partial<TaskReview> = {},
): TaskReview {
  return {
    id: 'task-1',
    siteId: 'site-1',
    templateId: 'template-1',
    taskDate: '2026-12-01',
    position: 0,
    startsAt: '2026-12-01T00:00:00.000Z',
    dueAt: '2026-12-01T10:00:00.000Z',
    status: 'submitted',
    createdAt: stamp,
    inspectionId: 'inspection-1',
    inspectionStatus: 'submitted',
    score: null,
    submittedAt: stamp,
    decidedAt: null,
    site: {
      id: 'site-1',
      code: 'YP-001',
      name: '云畔咖啡 · 湖滨店',
      active: true,
      createdAt: stamp,
    },
    templateName: '开店检查',
    name: '早班开店检查',
    items: [makeItem(1, '门头灯箱'), makeItem(2, '冷柜温度')],
    ...overrides,
  };
}

export const chatFixtures: ChatMessage[] = [
  {
    id: 'msg-1',
    inspectionId: 'inspection-1',
    seq: '1',
    role: 'store_manager',
    authorId: 'user-1',
    displayName: '陈立',
    body: '冷柜温度已复测，标签重拍了一张。',
    imageUrl: null,
    createdAt: stamp,
  },
  {
    id: 'msg-2',
    inspectionId: 'inspection-1',
    seq: '2',
    role: 'admin',
    authorId: 'user-2',
    displayName: '周敏',
    body: '收到，这张可以了。',
    imageUrl: null,
    createdAt: '2026-12-01T09:31:00.000Z',
  },
];
