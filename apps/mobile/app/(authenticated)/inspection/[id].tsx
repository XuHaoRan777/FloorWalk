import { useLocalSearchParams, useRouter } from 'expo-router';
import { TaskDetailScreen } from '../../../components/mobile/task-detail-screen';
import { useSession } from '../../../components/mobile/session-provider';
import { useToday } from '../../../components/mobile/today-provider';

export default function InspectionPage() {
  const { id, position } = useLocalSearchParams<{
    id: string;
    position?: string;
  }>();
  const { session, expire } = useSession();
  const { today, loadToday } = useToday();
  const router = useRouter();
  if (!session) return null;
  // FW-053 裁决 #7：任务名取 TodayProvider 已加载的今日任务（不加请求、不改接口）；
  // 往日任务不在今日列表里，标题退回模板名（见 TaskDetailScreen）。
  const taskName = today?.tasks.find((task) => task.id === id)?.name;
  return (
    <TaskDetailScreen
      key={id}
      id={id}
      taskName={taskName}
      focusPosition={position ? Number(position) : undefined}
      onUnauthorized={expire}
      onTaskUpdated={loadToday}
      onOpenChat={(inspectionId) => router.push(`/chat/${inspectionId}`)}
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace('/today')
      }
    />
  );
}
