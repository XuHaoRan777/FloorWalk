import { View } from 'react-native';
import { ErrorBanner } from './error-banner';
import { MobileButton } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export function NotificationErrorHeader({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={{ gap: tokens.mobileSpace.sm }}>
      <ErrorBanner message={message} />
      <MobileButton onPress={onRetry} variant="secondary" style={{ alignSelf: 'flex-start' }}>
        重试
      </MobileButton>
    </View>
  );
}
