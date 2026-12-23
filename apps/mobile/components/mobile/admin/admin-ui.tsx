import { createContext, useContext } from 'react';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import tokens from '../../../mobile-tokens.json';
import { ErrorBanner } from '../error-banner';
import { classes, styles } from '../styles';
import { MobileText } from '../manager-ui';
import { MobileButton } from '../manager-ui';
import { MobileBackRow } from '../mobile-back-row';
import { AdminRouteHeader } from './admin-route-header';
import { routeStyles } from './admin-route-styles';
export { AdminField, AdminSelect, AdminToggle } from './admin-fields';
export { ConfirmAction } from '../mobile-confirm-action';

const AdminVisualContext = createContext<'shared' | 'route'>('shared');
export function AdminPage({
  title,
  header,
  routeHeader,
  children,
  loading,
  busy = false,
  error,
  message,
  onRefresh,
  showBack = true,
  backLabel = '返回',
  onBack,
  fixedFooter,
  visual = 'shared',
}: {
  title: string;
  // 页面自带页头（一级 Tab 品牌行＋标题、二级页顶栏）时替换默认页头；不传时行为不变。
  header?: ReactNode;
  routeHeader?: { label: string; subtitle?: string };
  children: ReactNode;
  loading: boolean;
  busy?: boolean;
  error: string | null;
  message?: string | null;
  onRefresh: () => void;
  showBack?: boolean;
  backLabel?: string;
  onBack?: () => void;
  fixedFooter?: ReactNode;
  visual?: 'shared' | 'route';
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshRequested, setRefreshRequested] = useState(false);

  useEffect(() => {
    if (!loading) setRefreshRequested(false);
  }, [loading]);

  function refresh() {
    if (loading || busy || refreshRequested) return;
    setRefreshRequested(true);
    onRefresh();
  }

  function goBack() {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/admin');
  }

  const pageHeader = header ? (
    header
  ) : visual === 'route' ? (
    <AdminRouteHeader
      label={routeHeader?.label ?? '商家巡检管理'}
      title={title}
      subtitle={routeHeader?.subtitle}
      showBack={showBack}
      backLabel={backLabel}
      onBack={goBack}
    />
  ) : (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
      {showBack ? (
        <MobileBackRow
          accessibilityLabel={backLabel}
          label={backLabel}
          onPress={goBack}
        />
      ) : null}
      <Text
        accessibilityRole="header"
        className={classes.foreground}
        style={[styles.heading, { flex: 1, marginTop: 0 }]}
      >
        {title}
      </Text>
    </View>
  );

  return (
    <AdminVisualContext.Provider value={visual}>
      <SafeAreaView
        className={
          visual === 'route' ? classes.mobileBackground : classes.background
        }
        edges={['top']}
        style={{ flex: 1 }}
      >
        <KeyboardAvoidingView
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : fixedFooter
                ? 'height'
                : undefined
          }
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1 }}>
            <ScrollView
              className={
                visual === 'route'
                  ? classes.mobileBackground
                  : classes.background
              }
              contentContainerStyle={[
                visual === 'route' ? routeStyles.page : styles.page,
                { flexGrow: 1 },
                fixedFooter ? { paddingBottom: tokens.space.md } : undefined,
              ]}
              contentInsetAdjustmentBehavior="automatic"
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl
                  colors={[tokens.mobile.primary]}
                  refreshing={refreshRequested && loading}
                  onRefresh={refresh}
                />
              }
            >
              {pageHeader}
              <ErrorBanner message={error} />
              {error ? (
                <MobileButton
                  disabled={loading || busy}
                  onPress={refresh}
                  variant="secondary"
                >
                  重试
                </MobileButton>
              ) : null}
              {loading ? (
                <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
                  <ActivityIndicator
                    accessibilityLabel="正在加载页面数据"
                    color={tokens.mobile.primary}
                    size="small"
                  />
                  <MobileText size="xs" tone="muted">
                    正在加载页面数据…
                  </MobileText>
                </View>
              ) : null}
              {message ? (
                <Text
                  accessibilityRole="alert"
                  className={classes.success}
                  style={styles.success}
                >
                  {message}
                </Text>
              ) : null}
              {children}
            </ScrollView>
            {fixedFooter ? (
              <View
                className={`${visual === 'route' ? classes.mobileSurface : 'bg-card'} border-t ${visual === 'route' ? classes.mobileBorder : 'border-border'}`}
                style={{
                  borderTopWidth: 1,
                  padding: tokens.space.sm,
                  paddingBottom:
                    visual === 'route'
                      ? tokens.space.sm + insets.bottom
                      : tokens.space.sm,
                }}
              >
                {fixedFooter}
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AdminVisualContext.Provider>
  );
}

export function AdminCard({
  children,
  testID,
}: {
  children: ReactNode;
  testID?: string;
}) {
  return <AdminCardContent children={children} testID={testID} />;
}

function AdminCardContent({
  children,
  testID,
}: {
  children: ReactNode;
  testID?: string;
}) {
  const visual = useContext(AdminVisualContext);
  return (
    <View
      className={
        visual === 'route'
          ? `${classes.mobileSurface} border ${classes.mobileBorder}`
          : classes.card
      }
      style={visual === 'route' ? routeStyles.card : styles.card}
      testID={testID}
    >
      {children}
    </View>
  );
}

export function AdminText({ children }: { children: ReactNode }) {
  const visual = useContext(AdminVisualContext);
  return (
    <Text
      className={
        visual === 'route' ? classes.mobileForeground : classes.foreground
      }
      style={visual === 'route' ? routeStyles.body : styles.value}
    >
      {children}
    </Text>
  );
}

