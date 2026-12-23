import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthBrand } from './auth-brand';
import { MobileText } from './manager-ui';
import { MobileTextInput } from './mobile-text-field';
import tokens from '../../mobile-tokens.json';

// 登录、找回密码共用的版式：品牌行在上、标题用文楷 title 角色（30）、说明 14 次级色；
// 表单写法同修改密码页（FW-057）：字段标签 12 SemiBold、标签与输入框 8、字段间 12、
// 输入框 48 高（MobileTextInput），最后一个字段到主按钮 20。
export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={authStyles.screen}>
      <ScrollView
        contentContainerStyle={authStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AuthBrand />
        <MobileText
          accessibilityRole="header"
          role="title"
          size="display"
          style={authStyles.heading}
        >
          {title}
        </MobileText>
        <MobileText
          role="fixed"
          size="base"
          style={authStyles.description}
          tone="muted"
        >
          {description}
        </MobileText>
        <View style={authStyles.form}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function AuthField({
  label,
  ...inputProps
}: { label: string } & Omit<
  ComponentProps<typeof MobileTextInput>,
  'accessibilityLabel'
>) {
  return (
    <View style={authStyles.field}>
      <MobileText role="fixed" size="sm" style={authStyles.label}>
        {label}
      </MobileText>
      <MobileTextInput accessibilityLabel={label} {...inputProps} />
    </View>
  );
}

export const authSubmitStyle: StyleProp<ViewStyle> = {
  marginTop: tokens.mobileSpace.sm,
};

export const authStyles = StyleSheet.create({
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingVertical: tokens.mobileSpace.xxxl,
  },
  heading: { marginTop: tokens.mobileSpace.xxl },
  description: { marginTop: tokens.mobileSpace.sm },
  form: {
    gap: tokens.mobileSpace.md,
    marginTop: tokens.mobileSpace.display,
    maxWidth: 460,
    width: '100%',
  },
  field: { gap: tokens.mobileSpace.sm },
  label: { fontFamily: tokens.font.sans.semibold, fontWeight: '600' },
  link: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
});
