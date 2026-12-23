import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatPanel } from '../../../components/mobile/chat-panel';
import { MobileText } from '../../../components/mobile/manager-ui';
import { MobileBackRow } from '../../../components/mobile/mobile-back-row';
import { useSession } from '../../../components/mobile/session-provider';
import tokens from '../../../mobile-tokens.json';

export default function NotificationChatPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useSession();
  if (!session || !id) return null;
  const isManager = session.user.role === 'store_manager';
  const goBack = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(isManager ? '/today' : '/admin/today');

  // FW-053 裁决 #3：二级页顶栏 720:162（返回行在上、标题在下，无品牌行），页边 20，同拍照页与记录详情。
  // 标题下的「任务名 · 门店」摘要（帧 432:681）消息接口没有，不另取（mobile-design.md「数据边界」）。
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <MobileBackRow
          accessibilityLabel="返回上级页面"
          label="返回"
          onPress={goBack}
        />
        <MobileText
          accessibilityRole="header"
          numberOfLines={2}
          role="title"
          size="xl"
          style={styles.title}
        >
          巡检聊天
        </MobileText>
      </View>
      <View style={styles.panel}>
        <ChatPanel inspectionId={id} variant="screen" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  header: {
    gap: tokens.mobileSpace.sm,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.md,
  },
  // 同 MobilePageHeading 标题字号（20/25）。
  title: { fontSize: 20, lineHeight: 25 },
  panel: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingBottom: tokens.mobileSpace.sm,
  },
});
