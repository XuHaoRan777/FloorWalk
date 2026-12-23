import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { TodayScreen } from '../../../components/mobile/today-screen';
import { useSession } from '../../../components/mobile/session-provider';
import { useToday } from '../../../components/mobile/today-provider';

export default function TodayPage() {
  const [refreshing, setRefreshing] = useState(false);
  const { session } = useSession();
  const router = useRouter();
  const { today, loadingError, loadToday } = useToday();
  useFocusEffect(
    useCallback(() => {
      void loadToday();
    }, [loadToday]),
  );
  if (!session) return null;

  const refresh = async () => {
    setRefreshing(true);
    try {
      await loadToday();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <TodayScreen
      today={today}
      todayError={loadingError}
      managerName={session.user.displayName}
      refreshing={refreshing}
      onRefresh={refresh}
      onOpenTask={(id) =>
        router.push({ pathname: '/inspection/[id]', params: { id } })
      }
      onOpenChat={(inspectionId) => router.push(`/chat/${inspectionId}`)}
    />
  );
}
