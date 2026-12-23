import DateTimePicker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { CalendarDays, Clock3 } from 'lucide-react-native';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { classes, styles } from '../styles';
import { AdminField } from './admin-ui';

const pad = (value: number) => String(value).padStart(2, '0');

// 日期/时刻字段：外观同二级页输入框（AdminField visual="route"：标签在上、48 高、圆角 10、浅描边），
// 原生端整块是一个按钮，右侧时钟/日历图标，点开系统选择器；可访问名照旧「标签：值」。
// Web 端仍是文本输入（测试按标签 fill）。
export function AdminDateTimeField({
  label,
  value,
  onChange,
  mode,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mode: 'date' | 'time';
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (Platform.OS === 'web') {
    return (
      <AdminField
        label={label}
        value={value}
        onChangeText={onChange}
        disabled={disabled}
        visual="route"
      />
    );
  }
  const selected = new Date();
  if (value) {
    const parts = value.split(mode === 'time' ? ':' : '-').map(Number);
    if (mode === 'time') selected.setHours(parts[0], parts[1], 0, 0);
    else selected.setFullYear(parts[0], parts[1] - 1, parts[2]);
  }
  const Icon = mode === 'time' ? Clock3 : CalendarDays;
  return (
    <View style={{ gap: tokens.space.xs }}>
      <Text className={classes.muted} style={styles.label}>
        {label}
      </Text>
      <Pressable
        accessibilityLabel={`${label}：${value || '请选择'}`}
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: disabled
            ? tokens.mobile.disabledBackground
            : pressed
              ? tokens.mobile.pressedBackground
              : tokens.mobile.surface,
          borderColor: open ? tokens.mobile.primary : tokens.mobile.border,
          borderRadius: tokens.mobileRadius.control,
          borderWidth: open ? 2 : 1,
          flexDirection: 'row',
          gap: tokens.mobileSpace.sm,
          height: 48,
          justifyContent: 'space-between',
          paddingHorizontal: tokens.mobileSpace.md,
        })}
      >
        <MobileText
          numberOfLines={1}
          role="number"
          size="base"
          tone={disabled || !value ? 'disabled' : 'foreground'}
          style={{ flexShrink: 1, fontVariant: ['tabular-nums'] }}
        >
          {value || '请选择'}
        </MobileText>
        <Icon
          color={
            disabled ? tokens.mobile.disabledForeground : tokens.mobile.mutedForeground
          }
          size={16}
        />
      </Pressable>
      {open ? (
        <>
          <DateTimePicker
            mode={mode}
            value={selected}
            is24Hour
            themeVariant="light"
            onDismiss={() => setOpen(false)}
            onValueChange={(_, next) => {
              if (Platform.OS === 'android') setOpen(false);
              onChange(
                mode === 'time'
                  ? `${pad(next.getHours())}:${pad(next.getMinutes())}`
                  : `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
              );
            }}
          />
          {Platform.OS === 'ios' ? (
            <MobileButton variant="secondary" onPress={() => setOpen(false)}>
              完成选择
            </MobileButton>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
