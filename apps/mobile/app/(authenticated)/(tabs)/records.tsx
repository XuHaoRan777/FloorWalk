import { useRouter } from 'expo-router';
import { RecordsScreen } from '../../../components/mobile/records-screen';
import { useSession } from '../../../components/mobile/session-provider';

export default function RecordsPage() {
  const router = useRouter();
  const { session, expire } = useSession();
  if (!session) return null;
  return (
    <RecordsScreen
      managerName={session.user.displayName}
      onOpenRecord={(record) => {
        router.push({
          pathname: '/records/[id]',
          params: {
            id: record.id,
            name: record.name,
            templateName: record.templateName,
            ...(record.taskDate ? { taskDate: record.taskDate } : {}),
          },
        });
      }}
      onUnauthorized={expire}
    />
  );
}
