import DashboardShell from '@/components/dashboard-shell';

export default function ClienteScreen() {
  return (
    <DashboardShell
      title="Área do cliente"
      description="Gerencie seus agendamentos e aproveite nossos serviços."
      items={[
        'Novo agendamento',
        'Meus agendamentos',
        'Histórico de atendimentos',
        'Meu perfil',
      ]}
      routes={{
        'Novo agendamento': '/agendamento',
        'Meus agendamentos': '/cliente/agendamentos',
        'Histórico de atendimentos': '/cliente/historico',
        'Meu perfil': '/cliente/perfil',
      }}
    />
  );
}