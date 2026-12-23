import tokens from '../mobile-tokens.json';
import '../global.css';
import Stack from 'expo-router/stack';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { Text, View } from 'react-native';
import lxgwWenKaiGBRegular from '../assets/fonts/LXGWWenKaiGB-Regular.ttf';
import lxgwWenKaiGBMedium from '../assets/fonts/LXGWWenKaiGB-Medium.ttf';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono';
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
} from '@expo-google-fonts/ibm-plex-sans';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GluestackUIProvider } from '../components/ui/gluestack-ui-provider';
import {
  SessionProvider,
  useSession,
} from '../components/mobile/session-provider';
import { classes, styles } from '../components/mobile/styles';

// 稿的页面底色是 --fw-mobile-background；react-navigation 默认主题的 #F2F2F2 不在调色板里，
// 它画在每个 Screen 的 Background 上，contentStyle 覆盖不到，只能从主题改。
const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: tokens.mobile.background },
};

function Routes() {
  const { session, hydrating } = useSession();
  if (hydrating)
    return (
      <View className={classes.background} style={styles.centered}>
        <Text className={classes.muted} style={styles.description}>
          正在恢复登录状态…
        </Text>
      </View>
    );
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: styles.app }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="index" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
      <Stack.Protected guard={!!session} redirectTo="/">
        <Stack.Screen name="(authenticated)" />
      </Stack.Protected>
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [tokens.font.mono.regular]: IBMPlexMono_400Regular,
    [tokens.font.sans.regular]: IBMPlexSans_400Regular,
    [tokens.font.sans.medium]: IBMPlexSans_500Medium,
    [tokens.font.sans.semibold]: IBMPlexSans_600SemiBold,
    [tokens.mobileFont.display.regular]: lxgwWenKaiGBRegular,
    [tokens.mobileFont.display.medium]: lxgwWenKaiGBMedium,
  });

  if (fontError) throw fontError;
  if (!fontsLoaded)
    return (
      <View style={styles.centered}>
        <Text>正在加载字体…</Text>
      </View>
    );

  return (
    <ThemeProvider value={navigationTheme}>
      <SafeAreaProvider>
        <GluestackUIProvider mode="light">
          <SessionProvider>
            <Routes />
          </SessionProvider>
        </GluestackUIProvider>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
