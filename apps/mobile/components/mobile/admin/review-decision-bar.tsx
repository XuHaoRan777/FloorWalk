import { useState } from 'react';
import { Lock } from 'lucide-react-native';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import type {
  TaskItemDecisionRequest,
  TaskReview,
  TaskReviewItem,
} from '@libs/shared';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileStatusTag } from '../mobile-status-tag';
import { AdminField } from './admin-fields';
import { reviewItemStatus } from './review-format';
import tokens from '../../../mobile-tokens.json';

type DecisionResult = TaskItemDecisionRequest['result'];

// 判定条：FW-053 plan 组件表 #3（待审、提交中、通过、不合格、打回、已改判、锁定/过期），
// 版式同底部操作栏 230:2：上下 12、左右 16（AdminPage 底栏已给 8，这里补足），
// 说明行 11 次级字两端对齐、与按钮间距 8；三个判定钮等分、44 高，提交中按钮显示加载与「保存中…」。
// 打回展开为理由输入＋「确认打回」「取消」；过打回时间时说明行下给锁形提示。
export function ReviewDecisionBar({
  task,
  item,
  busy,
  loading,
  pendingResult,
  reworkLocked,
  onDecide,
}: {
  task: TaskReview;
  item: TaskReviewItem;
  busy: boolean;
  loading: boolean;
  pendingResult: DecisionResult | null;
  reworkLocked: boolean;
  onDecide: (
    itemId: string,
    decision: TaskItemDecisionRequest,
  ) => Promise<boolean>;
}) {
  const [reworkDraft, setReworkDraft] = useState<{
    itemId: string;
    reason: string;
  } | null>(null);
  const draft = reworkDraft?.itemId === item.id ? reworkDraft : null;
  const notUploaded = !task.decidedAt && item.uploadedAt === null;
  const blocked = busy || loading || notUploaded;
  const status = reviewItemStatus(item);
  const saving = (result: DecisionResult) => busy && pendingResult === result;

  return (
    <View style={styles.bar} testID="review-decision-dock">
      <View style={styles.meta}>
        <MobileText
          numberOfLines={1}
          role="fixed"
          size="xs"
          style={textStyles.metaText}
          tone="muted"
        >
          {`当前检查项 · ${item.title}`}
        </MobileText>
        <MobileStatusTag
          status={status.status}
          label={status.label}
          variant="compact"
        />
      </View>
      {draft === null ? (
        <View style={styles.actions}>
          <MobileButton
            disabled={blocked || item.result === 'pass'}
            loading={saving('pass')}
            onPress={() => void onDecide(item.id, { result: 'pass' })}
            style={styles.action}
            testID="review-decision-pass"
          >
            {saving('pass') ? '保存中…' : '通过'}
          </MobileButton>
          <MobileButton
            disabled={blocked || reworkLocked || item.result === 'rework'}
            onPress={() =>
              setReworkDraft({
                itemId: item.id,
                reason: item.lastReworkReason ?? '',
              })
            }
            style={styles.action}
            testID="review-decision-rework"
            variant="secondary"
          >
            打回
          </MobileButton>
          <MobileButton
            disabled={blocked || item.result === 'fail'}
            loading={saving('fail')}
            onPress={() => void onDecide(item.id, { result: 'fail' })}
            style={styles.action}
            testID="review-decision-fail"
            variant="danger"
          >
            {saving('fail') ? '保存中…' : '不合格'}
          </MobileButton>
        </View>
      ) : (
        <View style={styles.rework}>
          <AdminField
            key={draft.itemId}
            label="打回理由"
            value={draft.reason}
            onChangeText={(reason) =>
              setReworkDraft((current) =>
                current?.itemId === draft.itemId
                  ? { ...current, reason }
                  : current,
              )
            }
            disabled={busy}
            multiline
            visual="route"
          />
          <View style={styles.actions}>
            <MobileButton
              disabled={blocked || !draft.reason.trim() || reworkLocked}
              loading={saving('rework')}
              onPress={() => {
                void onDecide(draft.itemId, {
                  result: 'rework',
                  reason: draft.reason.trim(),
                }).then((saved) => {
                  if (saved) setReworkDraft(null);
                });
              }}
              style={styles.action}
            >
              {saving('rework') ? '保存中…' : '确认打回'}
            </MobileButton>
            <MobileButton
              disabled={busy}
              onPress={() => setReworkDraft(null)}
              style={styles.action}
              variant="secondary"
            >
              取消
            </MobileButton>
          </View>
        </View>
      )}
      {reworkLocked ? (
        <View style={styles.locked}>
          <Lock
            color={tokens.mobile.mutedForeground}
            size={12}
            strokeWidth={2}
          />
          <MobileText role="fixed" size="xs" tone="muted">
            已过打回时间，仅可判通过或不合格。
          </MobileText>
        </View>
      ) : null}
    </View>
  );
}

const styles = {
  bar: {
    gap: tokens.mobileSpace.sm,
    paddingHorizontal: tokens.mobileSpace.sm,
    paddingVertical: tokens.mobileSpace.xs,
  },
  meta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
  },
  actions: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  // MobileButton 默认最小宽 152，三键等分时放开，左右内边距收到 4。
  action: { flex: 1, minWidth: 0, paddingHorizontal: tokens.mobileSpace.xs },
  rework: { gap: tokens.mobileSpace.sm },
  locked: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.xs,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  metaText: { flex: 1 },
} satisfies Record<string, TextStyle>;
