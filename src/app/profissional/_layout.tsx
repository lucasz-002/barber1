import { Stack } from 'expo-router';
import RoleGuard from '@/components/role-guard';

export default function ProfissionalLayout() {
  return (
    <RoleGuard role="professional">
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}