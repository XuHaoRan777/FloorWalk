import { StyleSheet } from 'react-native';
import tokens from '../../mobile-tokens.json';

// 当前任务帧 697:2：条目之间顶分隔线、上下 16、块间 12；聚焦条目主色 2px 描边。
export const taskItemStyles = StyleSheet.create({
  item: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.lg,
  },
  focused: {
    borderColor: tokens.mobile.primary,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 2,
    paddingHorizontal: tokens.mobileSpace.sm,
  },
  criteria: { gap: tokens.mobileSpace.xs },
  facts: { gap: tokens.mobileSpace.md },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.mobileSpace.sm,
  },
  // 帧内两格各约 165 宽、间距 8，不拉伸占满整行。
  photoCell: { minWidth: 140, width: '47%' },
  sectionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
  },
  shrink: { flexShrink: 1 },
  trailingText: { flexShrink: 0, textAlign: 'right' },
  assessment: { gap: tokens.mobileSpace.sm },
  noteInput: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    color: tokens.mobile.foreground,
    fontSize: tokens.mobileType.base,
    minHeight: 80,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.md,
    textAlignVertical: 'top',
  },
  focusedInput: {
    borderColor: tokens.mobile.primary,
    borderWidth: 2,
    boxShadow: tokens.mobileShadow.focus,
  },
  disabledInput: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderColor: tokens.mobile.border,
    color: tokens.mobile.disabledForeground,
  },
  submitButton: { width: '100%' },
});
