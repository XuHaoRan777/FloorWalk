import { StyleSheet } from 'react-native';
import tokens from '../../mobile-tokens.json';

export const notificationInboxStyles = StyleSheet.create({
  screen: {
    backgroundColor: tokens.mobile.background,
    flex: 1,
    paddingHorizontal: tokens.mobileSpace.xl,
  },
  loadingMore: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'center',
    paddingVertical: tokens.mobileSpace.md,
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    gap: tokens.mobileSpace.sm,
    justifyContent: 'center',
  },
  // 帧 663:4440/663:4579：空态是标题行下方的虚线圆角卡，错误态左对齐（危险色标题＋说明＋次按钮重试）。
  emptyList: {
    flexGrow: 1,
    paddingBottom: tokens.mobileSpace.display,
    paddingTop: tokens.mobileSpace.xxl,
  },
  emptyState: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderStyle: 'dashed',
    borderWidth: 1,
    minHeight: 166,
  },
  errorState: {
    alignItems: 'flex-start',
    gap: tokens.mobileSpace.md,
  },
  retryButton: { minWidth: 152 },
  notificationList: {
    gap: 0,
    paddingBottom: tokens.mobileSpace.display,
    paddingTop: tokens.mobileSpace.lg,
  },
  // 帧 661:4622：分组标题「未读/已读」无分隔线，第二组与上一组末行留出段距；行只有底部细线。
  sectionHeading: {
    paddingBottom: tokens.mobileSpace.xs,
    paddingTop: tokens.mobileSpace.sm,
  },
  laterSection: { paddingTop: tokens.mobileSpace.lg },
  notificationRow: {
    alignItems: 'flex-start',
    borderBottomColor: tokens.mobile.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minHeight: 76,
    paddingVertical: tokens.mobileSpace.md,
  },
  // 通知行组件 650:41：未读标题 SemiBold、已读 Regular（figma.md 第四批盲评回修）；描述两行高，时间行与上方留段距。
  unreadTitle: { fontFamily: tokens.font.sans.semibold, fontWeight: '600' },
  readTitle: { fontFamily: tokens.font.sans.regular, fontWeight: '400' },
  description: { marginBottom: tokens.mobileSpace.sm },
  unreadDot: {
    backgroundColor: tokens.mobile.primary,
    borderRadius: tokens.mobileRadius.pill,
    height: 8,
    marginTop: 6,
    width: 8,
  },
  readDot: {
    backgroundColor: tokens.mobile.disabledForeground,
    borderRadius: tokens.mobileRadius.pill,
    height: 8,
    marginTop: 6,
    width: 8,
  },
  notificationCopy: {
    flex: 1,
    gap: tokens.mobileSpace.xs,
    minWidth: 0,
  },
  pressedRow: { backgroundColor: tokens.mobile.primarySoft },
});
