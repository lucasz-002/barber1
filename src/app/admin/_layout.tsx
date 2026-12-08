import { Stack } from 'expo-router';
import RoleGuard from '@/components/role-guard';

export default function AdminLayout() {
  return (
    <RoleGuard role="admin">
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}