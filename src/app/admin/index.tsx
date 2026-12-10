import DashboardShell from '@/components/dashboard-shell';

export default function AdminScreen() {
  return (
    <DashboardShell
      title="Painel administrativo"
      description="Gerencie seu estabelecimento em um único lugar."
      items={[
        'Agendamentos',
        'Clientes',
        'Profissionais',
        'Categorias',
        'Serviços',
        'Produtos',
        'Vendas',
        'Financeiro',
        'Despesas',
        'Relatórios',
        'Configurações',
        'Horários de funcionamento',
        'Bloqueios de agenda',
        'Consultar disponibilidade',
        'Novo agendamento',
      ]}
      routes={{
        Profissionais: '/admin/profissionais',
        Categorias: '/admin/categorias',
        Serviços: '/admin/servicos',
        'Horários de funcionamento': '/admin/horarios',
        'Bloqueios de agenda': './admin/bloqueios',
        'Consultar disponibilidade': './admin/disponibilidade',
        'Agendamentos': '/admin/agendamentos',
        'Clientes': './admin/clientes',
        'Novo agendamento': './admin/novo-agendamento',
      }}
    />
  );
}
