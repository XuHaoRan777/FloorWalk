import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { useState } from 'react';
import type { TaskReviewItem } from '@libs/shared';
import { MobileText } from '../manager-ui';
import { MobileStatusTag } from '../mobile-status-tag';
import { ReviewChangeRecord } from './review-change-record';
import { ReviewEvidence } from './review-evidence';
import {
  reviewItemStatus,
  reviewResultLabels,
  reviewTime,
} from './review-format';
import tokens from '../../../mobile-tokens.json';

// 可访问名称沿用改样式前的「当前判定」口径（待判定/通过/打回/不合格），可见标签按裁决 #5 显示待提交/待审。
const accessibleLabels = { pending: '待判定', ...reviewResultLabels } as const;

// 审核项卡：FW-053 plan 组件表 #9（编号/检查项名、判定标签、0/1/多张照片、说明/提交人时间/改判记录；
// 待审、通过、不合格、打回、已改判、当前项）。卡片同列表卡片 178:165：白底、1 px 浅描边、圆角 10、内边距 12；
// 当前项（选中）为主色浅底＋主色描边、编号与名称主色。标题行同检查项行 inline（编号 14 次级数字、名称 14/600），
// 说明区 12 次级字逐行排列，照片为两列照片卡（同记录详情），改判记录在最下方。
export function ReviewItem({
  item,
  selected,
  onSelect,
}: {
  item: TaskReviewItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const status = reviewItemStatus(item);
  const hasHistory =
    item.firstResult !== null &&
    (item.firstResult !== item.result || item.manuallyDecidedAfterCompletion);
  const titleTone = selected ? 'primary' : 'foreground';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        '选择检查项 ' +
        item.position +
        '，' +
        item.title +
        '，当前判定' +
        accessibleLabels[item.result] +
        (item.incomplete ? '，未完成' : '')
      }
      accessibilityState={{ selected }}
      onPress={onSelect}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selected,
        pressed && !selected && styles.pressed,
        focused && styles.focused,
      ]}
      testID={'review-item-' + item.position}
    >
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <View style={styles.titleRow}>
            <MobileText
              role="number"
              size="base"
              style={textStyles.index}
              tone={selected ? 'primary' : 'muted'}
            >
              {String(item.position).padStart(2, '0')}
            </MobileText>
            <MobileText size="base" style={textStyles.title} tone={titleTone}>
              {item.title + (item.critical ? ' · 严重项' : '')}
            </MobileText>
          </View>
          <MobileText size="xs" tone="muted" style={textStyles.indented}>
            {item.minPhotoCount > 0
              ? '至少 ' + item.minPhotoCount + ' 张照片'
              : '可不上传照片，需填写备注'}
          </MobileText>
        </View>
        <MobileStatusTag
          status={status.status}
          label={status.label + (item.incomplete ? ' · 未完成' : '')}
        />
      </View>

      <View style={styles.body}>
        <MobileText role="fixed" size="sm" tone="muted">
          {(item.uploadedByName ?? '系统') +
            ' · 上传于 ' +
            reviewTime(item.uploadedAt)}
        </MobileText>
        {item.selfAssessment ? (
          <MobileText size="sm" tone="muted">
            {'自评：' + (item.selfAssessment === 'pass' ? '通过' : '不通过')}
          </MobileText>
        ) : null}
        {item.acceptanceCriteria ? (
          <MobileText size="sm">
            {'验收要点：' + item.acceptanceCriteria}
          </MobileText>
        ) : null}
        {item.aiReason ? (
          <MobileText size="sm">{'AI 理由：' + item.aiReason}</MobileText>
        ) : null}
        {item.lastReworkReason ? (
          <View style={styles.rework}>
            <MobileText size="sm" tone="warning">
              {'打回理由：' + item.lastReworkReason}
            </MobileText>
          </View>
        ) : null}
        {item.note ? (
          <MobileText size="sm">{'备注：' + item.note}</MobileText>
        ) : null}
        {item.evidence.length ? (
          <View style={styles.photoGrid}>
            {item.evidence.map((evidence) => (
              <View key={evidence.id} style={styles.photoCell}>
                <ReviewEvidence id={evidence.id} />
              </View>
            ))}
          </View>
        ) : null}
        {hasHistory && item.firstResult ? (
          <ReviewChangeRecord
            firstResult={reviewResultLabels[item.firstResult]}
            currentResult={accessibleLabels[item.result]}
            manuallyDecidedAfterCompletion={item.manuallyDecidedAfterCompletion}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = {
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
  selected: {
    backgroundColor: tokens.mobile.primarySoft,
    borderColor: tokens.mobile.primary,
  },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
  // 键盘焦点：描边加粗为主色，不改外框尺寸以外的布局。
  focused: { borderColor: tokens.mobile.primary, borderWidth: 2, padding: 11 },
  heading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
    minHeight: 44,
  },
  headingText: { flex: 1, gap: 2, minWidth: 0, paddingTop: 2 },
  titleRow: {
    alignItems: 'baseline',
    columnGap: tokens.mobileSpace.sm,
    flexDirection: 'row',
    minWidth: 0,
  },
  body: { gap: tokens.mobileSpace.xs },
  rework: {
    backgroundColor: tokens.mobile.warningTint,
    borderLeftColor: tokens.mobile.warning,
    borderLeftWidth: 2,
    borderRadius: 4,
    paddingHorizontal: tokens.mobileSpace.sm,
    paddingVertical: tokens.mobileSpace.xs,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.mobileSpace.sm,
    paddingTop: tokens.mobileSpace.xs,
  },
  // 同记录详情照片格：两格各约 47%、间距 8。
  photoCell: { minWidth: 140, width: '47%' },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  index: { fontVariant: ['tabular-nums'], minWidth: 20 },
  title: {
    flexShrink: 1,
    fontFamily: tokens.font.sans.semibold,
    fontWeight: '600',
  },
  // 说明行与名称左对齐：编号最小宽 20 + 列间 8。
  indented: { paddingLeft: 28 },
} satisfies Record<string, TextStyle>;
