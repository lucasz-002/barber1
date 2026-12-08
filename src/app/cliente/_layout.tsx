import { Stack } from 'expo-router';
import RoleGuard from '@/components/role-guard';

export default function ClienteLayout() {
  return (
    <RoleGuard role="client">
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}