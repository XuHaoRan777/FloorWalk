import { Image, View } from 'react-native';
import type { ChatMessage } from '@libs/shared';
import { MobileText } from './manager-ui';
import { styles } from './chat-panel.styles';

// 稿「聊天气泡」总览帧 248:376 的时间写法：11月24日 15:20。
// 固定 zh-CN 与 Asia/Shanghai，宿主 locale／时区不参与。
const messageTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const roleLabels = {
  store_manager: '店长',
  admin: '商家管理员',
} as const;

// 聊天气泡 248:27（FW-057 T01）：作者行在气泡外上方；本人发的靠右、浅主色底，对方靠左、白底，
// 两者都是 1 px 浅描边、圆角 10、内边距 12、宽度上限 236；图片消息图在上、正文在下（248:376 图片变体）。
export function ChatMessageRow({
  message,
  own = false,
  onRefreshImage,
}: {
  message: ChatMessage;
  own?: boolean;
  onRefreshImage: (messageId: string) => void;
}) {
  return (
    <View
      style={[styles.message, own ? styles.messageOwn : null]}
      testID={`chat-message-${message.id}`}
    >
      <View style={[styles.messageMetadata, own ? styles.messageMetadataOwn : null]}>
        <MobileText size="sm" tone="muted" numberOfLines={1} style={styles.messageAuthor}>
          {message.displayName}
        </MobileText>
        <MobileText role="fixed" size="sm" tone="muted">
          · {roleLabels[message.role]} ·
        </MobileText>
        <MobileText role="number" size="sm" tone="muted">
          {messageTime.format(new Date(message.createdAt))}
        </MobileText>
      </View>
      <View style={[styles.bubble, own ? styles.bubbleOwn : styles.bubbleOther]}>
        {message.imageUrl ? (
          <Image
            accessibilityLabel="聊天图片"
            onError={() => onRefreshImage(message.id)}
            resizeMode="contain"
            source={{ uri: message.imageUrl }}
            style={styles.chatImage}
          />
        ) : null}
        {message.body ? (
          <MobileText size="base" style={styles.messageBody}>
            {message.body}
          </MobileText>
        ) : null}
      </View>
    </View>
  );
}
