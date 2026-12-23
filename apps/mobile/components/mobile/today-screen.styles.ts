import { StyleSheet } from 'react-native';
import tokens from '../../mobile-tokens.json';

export const todayStyles = StyleSheet.create({
  screen: {
    backgroundColor: tokens.mobile.background,
    flex: 1,
  },
  page: {
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.lg,
  },
  listHeaderBottomSpacing: {
    marginBottom: tokens.mobileSpace.md,
  },
  homeHeader: {
    paddingHorizontal: tokens.mobileSpace.xl,
  },
  listHeader: {
    gap: tokens.mobileSpace.lg,
  },
  pageHeading: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    justifyContent: 'space-between',
  },
  pageHeadingText: {
    flex: 1,
    gap: tokens.mobileSpace.xs,
    minWidth: 0,
  },
  // 稿大数字 36/500 文楷 Medium，不在 mobileType scale，用字面值（不新增 token）。
  bigNumber: {
    fontFamily: tokens.mobileFont.display.medium,
    fontSize: 36,
    fontWeight: '500',
    lineHeight: 45,
  },
  progress: {
    gap: tokens.mobileSpace.md,
  },
  progressSummary: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: tokens.mobileSpace.lg,
  },
  reworkNotice: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primaryTint,
    borderRadius: 12,
    flexDirection: 'row',
    height: 56,
    justifyContent: 'space-between',
    paddingLeft: 12,
    paddingRight: 6,
  },
  reworkNoticeText: {
    color: tokens.mobile.foreground,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 20,
    width: 226,
  },
  reworkNoticeButton: {
    alignSelf: 'center',
    borderRadius: 10,
    height: 44,
    minHeight: 44,
    paddingHorizontal: 16,
    width: 94,
  },
  reworkNoticeButtonLabel: {
    color: tokens.mobile.surface,
    fontFamily: tokens.mobileFont.display.medium,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 21,
  },
  resumeCard: {
    borderRadius: tokens.mobileRadius.card,
    boxShadow: 'none',
  },
  resumeHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  resumeCopy: {
    gap: tokens.mobileSpace.xs,
  },
  resumeButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    paddingHorizontal: tokens.mobileSpace.xxl,
  },
  taskHeading: {
    gap: tokens.mobileSpace.xs,
  },
  emptyState: {
    alignSelf: 'stretch',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderWidth: 1,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 228,
  },
  stateWrap: {
    flexGrow: 1,
    gap: tokens.mobileSpace.lg,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.lg,
  },
});
