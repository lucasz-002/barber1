import DashboardShell from '@/components/dashboard-shell';

export default function ProfissionalScreen() {
  return (
    <DashboardShell
      title="Área do profissional"
      description="Organize sua agenda e acompanhe seus atendimentos."
      items={[
        'Minha agenda',
        'Meus atendimentos',
        'Meus clientes',
        'Histórico',
        'Meu perfil',
      ]}
      routes={{
        'Minha agenda': '/profissional/agenda',
        'Meus atendimentos': '/profissional/agenda',
        'Meus clientes': '/profissional/clientes',
        'Histórico': '/profissional/historico',
        'Meu perfil': '/profissional/perfil',
      }}
    />
  );
}