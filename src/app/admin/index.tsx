
import DashboardShell from '@/components/dashboard-shell';

export default function AdminScreen() {
  return (
    <DashboardShell
      title="Painel administrativo"
      description="Gerencie seu estabelecimento em um único lugar."
      items={[
        'Agendamentos',
        'Novo agendamento',
        'Clientes',
        'Profissionais',
        'Categorias',
        'Serviços',
        'Pagamentos',
        'Despesas',
        'Financeiro',
        'Relatórios',
        'Histórico financeiro',
        'Horários de funcionamento',
        'Bloqueios de agenda',
        'Consultar disponibilidade',
        'Configurações',
      ]}
      routes={{
        'Agendamentos': '/admin/agendamentos',
        'Novo agendamento': '/admin/novo-agendamento',
        'Clientes': '/admin/clientes',
        'Profissionais': '/admin/profissionais',
        'Categorias': '/admin/categorias',
        'Serviços': '/admin/servicos',
        'Pagamentos': '/admin/pagamentos',
        'Despesas': '/admin/despesas',
        'Financeiro': '/admin/financeiro',
        'Relatórios': '/admin/relatorios',
        'Histórico financeiro': '/admin/historico-financeiro',
        'Horários de funcionamento': '/admin/horarios',
        'Bloqueios de agenda': '/admin/bloqueios',
        'Consultar disponibilidade': '/admin/disponibilidade',
        'Configurações': '/admin/configuracoes',
      }}
    />
  );
}
