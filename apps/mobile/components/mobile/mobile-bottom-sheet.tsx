import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '../../mobile-tokens.json';
import { ErrorBanner } from './error-banner';
import { MobileText } from './manager-ui';

// 底部弹层：Figma 252:26（默认、键盘可见、提交中、错误；总览 252:413），参照底部操作栏 230:2。
// 黑色 45% 遮罩盖住页面和底栏；白色表面、顶部圆角 20、拖动条；标题加可选说明；内容区可滚动。
// 错误挂在内容末尾、操作栏之上，已填内容保留；操作栏顶分隔线、上下 12 左右 16，补系统手势区。
// 键盘可见时整块随键盘上移（两端都用 padding，Android 是 edge-to-edge，窗口不会自行缩），聚焦字段和提交按钮留在键盘上方。提交中由调用方把主按钮置为 loading，
// 并传 busy：此时点遮罩和系统返回都不关闭。
export function MobileBottomSheet({
  title,
  description,
  error,
  busy = false,
  onClose,
  actions,
  children,
  testID,
}: {
  title: string;
  description?: string;
  error?: string | null;
  busy?: boolean;
  onClose: () => void;
  actions: ReactNode;
  children: ReactNode;
  testID?: string;
}) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={close}
      statusBarTranslucent
      transparent
      visible
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.root}
      >
        <Pressable accessible={false} onPress={close} style={styles.backdrop} />
        <View accessibilityViewIsModal style={styles.sheet} testID={testID}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <MobileText
              accessibilityRole="header"
              numberOfLines={2}
              role="title"
              size="lg"
              style={textStyles.title}
            >
              {title}
            </MobileText>
            {description ? (
              <MobileText numberOfLines={2} size="sm" tone="muted">
                {description}
              </MobileText>
            ) : null}
          </View>
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            style={styles.scroll}
          >
            {children}
            <ErrorBanner message={error ?? null} />
          </ScrollView>
          <View
            style={[
              styles.actions,
              { paddingBottom: tokens.mobileSpace.md + insets.bottom },
            ]}
          >
            {actions}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = {
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    backgroundColor: tokens.mobile.overlay,
    bottom: 0,
    left: 0,
    opacity: 0.45,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  sheet: {
    backgroundColor: tokens.mobile.surface,
    borderTopLeftRadius: tokens.mobileRadius.card,
    borderTopRightRadius: tokens.mobileRadius.card,
    maxHeight: '90%',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.pill,
    height: 4,
    marginTop: tokens.mobileSpace.sm,
    width: 36,
  },
  header: {
    gap: tokens.mobileSpace.xs,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingTop: tokens.mobileSpace.md,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: {
    gap: tokens.mobileSpace.md,
    paddingBottom: tokens.mobileSpace.lg,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingTop: tokens.mobileSpace.md,
  },
  actions: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingTop: tokens.mobileSpace.md,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  title: { fontWeight: '600', lineHeight: 24 },
} satisfies Record<string, TextStyle>;
