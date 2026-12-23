import { Pressable, StyleSheet, View } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 本地种子数据（apps/api/src/db/seed.ts）里的账号，只在开发包里出现，生产包里 __DEV__ 为 false。
export const devTestAccounts = [
  { label: '店长', loginName: 'inspector@northbean.example' },
  { label: '管理员', loginName: 'hq@northbean.example' },
] as const;

export const devTestPassword = 'northbean-demo';

export const showDevTestAccounts = __DEV__;

export function DevTestAccounts({
  activeLoginName,
  onPick,
}: {
  activeLoginName: string;
  onPick: (loginName: string, password: string) => void;
}) {
  if (!showDevTestAccounts) return null;
  return (
    <View style={styles.wrap}>
      <MobileText role="fixed" size="xs" tone="muted">
        测试账号（仅开发环境）
      </MobileText>
      <View style={styles.row}>
        {devTestAccounts.map((account) => {
          const active = account.loginName === activeLoginName;
          return (
            <Pressable
              key={account.loginName}
              accessibilityRole="button"
              accessibilityLabel={`填入测试账号：${account.label}`}
              accessibilityState={{ selected: active }}
              onPress={() => onPick(account.loginName, devTestPassword)}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && styles.chipPressed,
              ]}
              testID={`dev-account-${account.loginName}`}
            >
              <MobileText
                role="fixed"
                size="sm"
                style={active ? styles.chipTextActive : undefined}
              >
                {account.label}
              </MobileText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: tokens.mobileSpace.sm, marginTop: tokens.mobileSpace.sm },
  row: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  chip: {
    alignItems: 'center',
    borderColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: tokens.mobileSpace.lg,
  },
  chipActive: {
    backgroundColor: tokens.mobile.primarySoft,
    borderColor: tokens.mobile.primary,
  },
  chipPressed: { backgroundColor: tokens.mobile.pressedBackground },
  chipTextActive: { color: tokens.mobile.primary },
});
