import {
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { ImagePlus } from 'lucide-react-native';
import { MobileButton, MobileText } from './manager-ui';
import { styles } from './chat-panel.styles';
import tokens from '../../mobile-tokens.json';

export function ChatComposer({
  busy,
  imageName,
  text,
  sendDisabled,
  onChooseImage,
  onChangeText,
  onSend,
}: {
  busy: boolean;
  imageName: string | null;
  text: string;
  sendDisabled: boolean;
  onChooseImage: () => void;
  onChangeText: (value: string) => void;
  onSend: () => void;
}) {
  return (
    <View style={styles.composer}>
      {imageName ? (
        <MobileText
          size="xs"
          tone="muted"
          numberOfLines={1}
        >
          {imageName}
        </MobileText>
      ) : null}
      {/* 帧 432:681：输入框占满一行，选图与发送在下一行两端；字数并在发送左侧。 */}
      <TextInput
        accessibilityLabel="聊天内容"
        editable={!busy}
        hitSlop={{ top: 1, bottom: 1, left: 0, right: 0 }}
        multiline
        // RN Web 的 textarea 默认 2 行，首屏输入框照帧为单行 48 高，随内容长到 maxHeight。
        numberOfLines={1}
        onChangeText={onChangeText}
        placeholder="输入消息"
        placeholderTextColor={tokens.mobile.disabledForeground}
        style={styles.messageInput}
        value={text}
      />
      <View style={styles.composerRow}>
        <Pressable
          accessibilityLabel="选择图片"
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onChooseImage}
          style={({ pressed }) => [
            styles.imageButton,
            pressed && styles.imageButtonPressed,
          ]}
        >
          <ImagePlus color={tokens.mobile.primary} size={20} />
        </Pressable>
        <MobileText
          accessibilityLiveRegion="polite"
          role="number"
          size="xs"
          tone="muted"
          style={styles.composerCount}
        >
          {text.length}/1000
        </MobileText>
        <MobileButton
          disabled={sendDisabled}
          onPress={onSend}
          style={styles.sendButton}
        >
          发送
        </MobileButton>
      </View>
    </View>
  );
}
