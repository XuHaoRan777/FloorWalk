import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { MobileButton, MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 确认弹窗 250:17（总览 250:383）在代码里是原位展开的确认（step4「ConfirmAction 是按钮原位内联展开」，
// 用户认了按代码画内联确认），FW-053 裁决 #6：删除/移除类入口用危险色文字链接，点了在原位展开
// 「说明 + 取消 / 确认X」。帧 709:3768（删除方案）、315:963（停用）、290:783（重新启用为普通确认）。
// 可访问名不变：入口仍是按钮「X」，确认仍是按钮「确认X」，取消仍是「取消」。
export function ConfirmAction({
  label,
  detail,
  onConfirm,
  disabled = false,
  tone = 'danger',
  previewConfirming = false,
}: {
  label: string;
  detail: string;
  onConfirm: () => void;
  disabled?: boolean;
  tone?: 'danger' | 'primary';
  previewConfirming?: boolean;
}) {
  const [confirming, setConfirming] = useState(previewConfirming);
  if (!confirming) {
    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={4}
        onPress={() => setConfirming(true)}
        style={({ pressed }) => [
          styles.link,
          pressed && !disabled && (tone === 'danger' ? styles.linkPressedDanger : styles.linkPressed),
        ]}
      >
        <MobileText
          role="fixed"
          size="base"
          tone={disabled ? 'disabled' : tone === 'danger' ? 'danger' : 'primary'}
          style={styles.linkText}
        >
          {label}
        </MobileText>
      </Pressable>
    );
  }
  return (
    <View style={styles.panel}>
      <MobileText size="base">{detail}</MobileText>
      <View style={styles.actions}>
        <MobileButton
          disabled={disabled}
          onPress={() => setConfirming(false)}
          style={styles.action}
          variant="secondary"
        >
          取消
        </MobileButton>
        <MobileButton
          disabled={disabled}
          onPress={() => {
            setConfirming(false);
            onConfirm();
          }}
          style={styles.action}
          variant={tone}
        >
          {`确认${label}`}
        </MobileButton>
      </View>
    </View>
  );
}

const styles = {
  link: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: tokens.mobileRadius.control,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: tokens.mobileSpace.xs,
  },
  linkPressed: { backgroundColor: tokens.mobile.primarySoft },
  linkPressedDanger: { backgroundColor: tokens.mobile.dangerTint },
  linkText: { fontFamily: tokens.font.sans.medium, fontWeight: '500' },
  panel: { gap: tokens.mobileSpace.md },
  actions: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  action: { flex: 1, minWidth: 0 },
} satisfies Record<string, ViewStyle | TextStyle>;
