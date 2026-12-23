import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FileText } from 'lucide-react-native';
import type { InspectionDetail } from '@libs/shared';
import { ErrorBanner } from '../../../components/mobile/error-banner';
import { InspectionChatEntry } from '../../../components/mobile/inspection-chat-entry';
import { useSession } from '../../../components/mobile/session-provider';
import { MobileSurfaceCard } from '../../../components/mobile/manager-data-ui';
import { MobileEmptyState } from '../../../components/mobile/mobile-empty-state';
import { MobileButton, MobileText } from '../../../components/mobile/manager-ui';
import { MobileBackRow } from '../../../components/mobile/mobile-back-row';
import { MobileCriteriaRow } from '../../../components/mobile/mobile-criteria-row';
import { MobileLoadingState } from '../../../components/mobile/mobile-loading-state';
import { MobilePhotoSlot } from '../../../components/mobile/manager-task-ui';
import { MobileScoreBadge } from '../../../components/mobile/mobile-score-badge';
import { MobileStatusTag } from '../../../components/mobile/mobile-status-tag';
import { ApiError, api, userFacingError } from '../../../lib/api';
import { evidenceUrl } from '../../../lib/api/records';
import tokens from '../../../mobile-tokens.json';

const statusLabels: Record<InspectionDetail['status'], string> = {
  draft: '草稿',
  submitted: '待审核',
  in_review: '审核中',
  rework: '待补交',
  failed: '未通过',
  passed: '已通过',
};

const statusTags = {
  draft: 'pending',
  submitted: 'submitted',
  in_review: 'in_progress',
  rework: 'rework',
  failed: 'failed',
  passed: 'completed',
} as const;

const resultLabels = {
  pending: '未检查',
  pass: '合格',
  rework: '打回',
  fail: '不合格',
} as const;

const resultTags = {
  pending: 'pending',
  pass: 'completed',
  rework: 'rework',
  fail: 'failed',
} as const;

const reviewLabels = {
  start: '开始审核',
  approve: '审核通过',
  fail: '审核未通过',
  rework: '打回补交',
} as const;

function formatTaskDate(value: string | undefined, createdAt: string) {
  if (value) {
    const [, month, day] = value.split('-');
    return `${month}月${day}日`;
  }
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(createdAt));
}

function formatDateTime(value: string | null) {
  return value
    ? new Date(value).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

export default function RecordDetailPage() {
  const { id, name, templateName, taskDate } = useLocalSearchParams<{
    id: string;
    name?: string;
    templateName?: string;
    taskDate?: string;
  }>();
  const router = useRouter();
  const { session, expire } = useSession();
  const [detail, setDetail] = useState<InspectionDetail | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const next = await api.inspection(id);
      setDetail(next);
      const urls = await Promise.all(
        next.items.flatMap((item) =>
          item.evidence.map(async (evidence) => {
            const signed = await evidenceUrl(evidence.id);
            return [evidence.id, signed.url] as const;
          }),
        ),
      );
      setPhotoUrls(Object.fromEntries(urls));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) expire();
      setError(userFacingError(cause));
    } finally {
      setLoading(false);
    }
  }, [expire, id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!session) return null;

  // FW-053 裁决 #3/#4：二级页顶栏（返回行＋标题摘要，无品牌行），可见标题＝任务名（记录列表接口的 `name`，
  // 经路由参数带入，不加请求），取不到退回模板名；heading 可访问名仍「巡检记录」，模板名在摘要卡下一行。
  const title = name || templateName || '巡检记录';
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.page}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <MobileBackRow
            accessibilityLabel="返回记录"
            label="返回记录"
            onPress={() => router.back()}
          />
          <MobileText
            accessibilityLabel="巡检记录"
            accessibilityRole="header"
            numberOfLines={2}
            role="title"
            size="xl"
            style={styles.title}
          >
            {title}
          </MobileText>
          <MobileText numberOfLines={2} role="fixed" size="sm" tone="muted">
            {`巡检记录 · ${detail ? formatTaskDate(taskDate, detail.createdAt) : ''}`}
          </MobileText>
        </View>
        {loading ? <MobileLoadingState label="正在加载巡检详情…" /> : null}
        <ErrorBanner message={error} />
        {error ? (
          <MobileButton
            accessibilityHint="重新读取巡检详情和照片"
            onPress={() => void load()}
            variant="secondary"
          >
            重新加载
          </MobileButton>
        ) : null}
        {detail ? (
          <>
            <View style={styles.statusGroup}>
              <View style={styles.statusSummary}>
                <MobileText role="fixed" size="sm" tone="muted">
                  任务状态
                </MobileText>
                <MobileStatusTag
                  status={statusTags[detail.status]}
                  label={statusLabels[detail.status]}
                />
                <MobileText role="fixed" size="xs" style={styles.statusMeta} tone="muted">
                  {detail.submittedAt ? '任务已提交' : '尚未提交'}
                </MobileText>
              </View>
              <MobileScoreBadge
                label={`巡检分数 · ${detail.items.length} 个检查项`}
                score={detail.score}
                style={styles.statusScore}
                variant="inline"
              />
            </View>
            <MobileSurfaceCard style={styles.summaryCard}>
              <View style={styles.summaryHeading}>
                <MobileText numberOfLines={2} size="lg" style={[styles.summarySite, styles.summarySiteTitle]}>
                  {detail.site.name}
                </MobileText>
              </View>
              <MobileText role="body" size="sm" tone="muted">
                {templateName || '巡检记录'} · {formatTaskDate(taskDate, detail.createdAt)}
              </MobileText>
              <View style={styles.summaryDetails} testID="record-detail-summary">
                <MobileText role="fixed" size="sm">
                  状态：{statusLabels[detail.status]}
                </MobileText>
                <MobileText role="fixed" size="sm">
                  分数：{detail.score === null ? '—' : `${detail.score} 分`}
                </MobileText>
                <MobileText role="fixed" size="sm" tone="muted">
                  创建时间：{formatDateTime(detail.createdAt)}
                </MobileText>
                <MobileText role="fixed" size="sm" tone="muted">
                  提交时间：{formatDateTime(detail.submittedAt)}
                </MobileText>
              </View>
            </MobileSurfaceCard>
            <InspectionChatEntry
              inspectionId={id}
              onOpen={(inspectionId) => router.push(`/chat/${inspectionId}`)}
              testID="record-chat-entry"
            />
            <View style={styles.sectionHeading}>
              <MobileText role="fixed" size="lg" style={styles.sectionTitle}>
                巡检项目
              </MobileText>
              <MobileText role="number" size="sm" tone="muted">
                {detail.items.length} 项
              </MobileText>
            </View>
            {detail.items.length === 0 ? (
              <MobileEmptyState
                icon={<FileText color={tokens.mobile.primaryText} size={20} />}
                title="当前巡检单没有检查项。"
                style={styles.emptyState}
              />
            ) : (
              detail.items.map((item, itemIndex) => (
                <View
                  key={item.id}
                  style={[styles.item, itemIndex > 0 && styles.itemDivider]}
                  testID={`record-item-${item.position}`}
                >
                  <MobileCriteriaRow
                    index={item.position}
                    title={item.title}
                    trailing={
                      <MobileStatusTag
                        status={resultTags[item.result]}
                        label={resultLabels[item.result]}
                      />
                    }
                    variant="inline"
                  />
                  {item.evidence.length ? (
                    <View style={styles.photoGrid}>
                      {item.evidence.map((evidence, index) => (
                        <View key={evidence.id} style={styles.photoCell}>
                          {photoUrls[evidence.id] ? (
                            <View testID={`record-photo-${evidence.id}`}>
                              <MobilePhotoSlot
                                accessibilityLabel={`${item.title}照片 ${index + 1}`}
                                count={`现场照片 ${String(index + 1).padStart(2, '0')}`}
                                source={{ uri: photoUrls[evidence.id] }}
                                state="taken"
                              />
                            </View>
                          ) : (
                            <MobilePhotoSlot label="正在加载照片…" state="uploading" />
                          )}
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {item.acceptanceCriteria.trim() ? (
                    <MobileText size="sm" tone="muted">
                      {item.acceptanceCriteria}
                    </MobileText>
                  ) : null}
                  <MobileText size="sm">备注：{item.note || '—'}</MobileText>
                </View>
              ))
            )}
            <View style={styles.sectionHeading}>
              <MobileText role="fixed" size="lg" style={styles.sectionTitle}>
                审核历史
              </MobileText>
            </View>
            {detail.reviews.length ? (
              detail.reviews.map((review) => (
                <MobileSurfaceCard key={review.id} style={styles.reviewCard}>
                  <MobileText role="fixed" size="base">
                    {reviewLabels[review.action]}
                  </MobileText>
                  <MobileText role="number" size="sm" tone="muted">
                    {formatDateTime(review.createdAt)}
                  </MobileText>
                  <MobileText size="sm">意见：{review.comment || '—'}</MobileText>
                </MobileSurfaceCard>
              ))
            ) : (
              <MobileEmptyState
                icon={<FileText color={tokens.mobile.primaryText} size={20} />}
                title="暂无审核记录。"
                style={styles.emptyState}
              />
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

// 记录详情帧 432:134 / 432:236 / 432:384（`.visual/step4/record-*.png`）：二级页顶栏 720:162 同拍照页，页边 20；
// 状态行与行内分数徽标 178:221 为 44 高浅描边行；检查项为顶分隔线的内联标题行（同拍照页 697:2），
// 照片两列照片卡；空检查项与空审核历史为虚线空状态卡。
const styles = {
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  page: {
    gap: tokens.mobileSpace.md,
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.md,
  },
  header: { gap: tokens.mobileSpace.sm, paddingBottom: tokens.mobileSpace.xs },
  // 同 MobilePageHeading 标题字号（20/25）。
  title: { fontSize: 20, lineHeight: 25 },
  // 状态行与分数行合为一张描边卡，中间 1 px 分隔，避免顶部三张平级卡片。
  statusGroup: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    overflow: 'hidden',
  },
  statusSummary: {
    alignItems: 'center',
    borderBottomColor: tokens.mobile.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 44,
    paddingHorizontal: tokens.mobileSpace.md,
  },
  statusMeta: { flex: 1, textAlign: 'right' },
  // 与上方状态卡、下方沟通入口同为 1 px 描边、圆角 10、内边距 12、无阴影。
  summaryCard: {
    borderRadius: tokens.mobileRadius.control,
    boxShadow: 'none',
    padding: tokens.mobileSpace.md,
  },
  summaryHeading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
  },
  summarySite: { flex: 1, minWidth: 0 },
  // 同记录列表卡标题字重（系统字体 600）。
  summarySiteTitle: { fontWeight: '600' },
  statusScore: { borderRadius: 0, borderWidth: 0 },
  summaryDetails: { gap: tokens.mobileSpace.xs },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: tokens.mobileSpace.sm,
  },
  // 同巡检记录列表「近期记录」分区标题字重。
  sectionTitle: { fontWeight: '500' },
  emptyState: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderStyle: 'dashed',
    borderWidth: 1,
    minHeight: 140,
  },
  item: { gap: tokens.mobileSpace.sm, paddingVertical: tokens.mobileSpace.sm },
  itemDivider: { borderTopColor: tokens.mobile.border, borderTopWidth: 1 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.mobileSpace.sm },
  // 同拍照页照片格：两格各约 165 宽、间距 8。
  photoCell: { minWidth: 140, width: '47%' },
  reviewCard: { borderRadius: tokens.mobileRadius.control },
} satisfies Record<string, import('react-native').ViewStyle | import('react-native').TextStyle>;
