import { MobileBottomBar } from '../../../components/mobile/mobile-bottom-bar';
import Tabs from 'expo-router/tabs';
import { Text, View } from 'react-native';

// 稿 211:2 的图标：今日待巡是日历带勾，记录是文档带行。
import { CalendarCheck, FileText, UserRound } from 'lucide-react-native';
import { useTabColors } from '../../../components/mobile/use-tab-colors';
import { useNotifications } from '../../../components/mobile/notification-provider';
import { MobileTabButton } from '../../../components/mobile/mobile-tab-button';
import { NotificationTabIcon } from '../../../components/mobile/notification-tab-icon';

export const unstable_settings = {
  initialRouteName: 'today',
};

export default function TabLayout() {
  const tabColors = useTabColors();
  const { unreadCount } = useNotifications();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: tabColors.background },
          tabBarActiveTintColor: tabColors.mobilePrimaryText,
          tabBarInactiveTintColor: tabColors.mutedForeground,
          // 稿 211:4：Tab 98x60、上内边距 8、图标与文字间隙 2；
          // 图标胶囊 44x28 圆角 10，选中填 primary-soft；文字 11px/13.75，选中 Bold。
          tabBarLabelStyle: {
            fontSize: 11,
            lineHeight: 13.75,
          },
          tabBarItemStyle: { minHeight: 60, paddingTop: 8, gap: 2 },
          tabBarLabel: ({ color, focused, children }) => (
            <Text
              style={{
                color,
                fontSize: 11,
                lineHeight: 13.75,
                fontWeight: focused ? '700' : '400',
              }}
            >
              {children}
            </Text>
          ),
          tabBarButton: (props) => <MobileTabButton {...props} />,
        }}
        tabBar={(props) => <MobileBottomBar {...props} />}
      >
        <Tabs.Screen
          name="today"
          options={{
            title: '今日待巡',
            tabBarAccessibilityLabel: '今日待巡',
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: focused
                    ? tabColors.mobilePrimarySoft
                    : 'transparent',
                  borderRadius: 10,
                  height: 28,
                  justifyContent: 'center',
                  width: 44,
                }}
              >
                <CalendarCheck color={color} size={20} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="records"
          options={{
            title: '记录',
            tabBarAccessibilityLabel: '记录',
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: focused
                    ? tabColors.mobilePrimarySoft
                    : 'transparent',
                  borderRadius: 10,
                  height: 28,
                  justifyContent: 'center',
                  width: 44,
                }}
              >
                <FileText color={color} size={20} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            title: '通知',
            tabBarAccessibilityLabel: unreadCount
              ? `通知，${unreadCount} 条未读`
              : '通知',
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: focused
                    ? tabColors.mobilePrimarySoft
                    : 'transparent',
                  borderRadius: 10,
                  height: 28,
                  justifyContent: 'center',
                  width: 44,
                }}
              >
                <NotificationTabIcon
                  color={color as string}
                  size={20}
                  unreadCount={unreadCount}
                />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: '我的',
            tabBarAccessibilityLabel: '我的',
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: focused
                    ? tabColors.mobilePrimarySoft
                    : 'transparent',
                  borderRadius: 10,
                  height: 28,
                  justifyContent: 'center',
                  width: 44,
                }}
              >
                <UserRound color={color} size={20} />
              </View>
            ),
          }}
        />
      </Tabs>
    </>
  );
}
