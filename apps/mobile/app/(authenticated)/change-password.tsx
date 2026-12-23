import { useRouter } from 'expo-router';
import { ChangePasswordScreen } from '../../components/mobile/change-password-screen';
import { useSession } from '../../components/mobile/session-provider';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { session, login } = useSession();
  const forced = session?.user.mustChangePassword ?? false;
  const home = session?.user.role === 'admin' ? '/admin/today' : '/today';
  return (
    <ChangePasswordScreen
      forced={forced}
      // 强制改密时其他路由被 _layout 的 Stack.Protected 挡住，不给返回（帧 767:3015）。
      onBack={
        forced
          ? undefined
          : () => (router.canGoBack() ? router.back() : router.replace(home))
      }
      onChanged={() => {
        if (session)
          login({
            ...session,
            user: { ...session.user, mustChangePassword: false },
          });
        router.replace(home);
      }}
    />
  );
}
