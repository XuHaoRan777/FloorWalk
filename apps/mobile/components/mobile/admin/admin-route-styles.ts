import tokens from '../../../mobile-tokens.json';

export const routeStyles = {
  heading: {
    fontFamily: tokens.mobileFont.display.regular,
    fontSize: tokens.mobileType.title,
    fontWeight: '700' as const,
    lineHeight: 29,
  },
  body: {
    fontSize: tokens.mobileType.sm,
    lineHeight: 20,
  },
  page: {
    padding: tokens.mobileSpace.xl,
    paddingBottom: tokens.space.xxl,
    gap: tokens.mobileSpace.md,
  },
  card: {
    borderRadius: tokens.mobileRadius.control,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
};
