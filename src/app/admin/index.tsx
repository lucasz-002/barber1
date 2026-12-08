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
        'Serviços',
        'Produtos',
        'Vendas',
        'Financeiro',
        'Despesas',
        'Relatórios',
        'Configurações',
      ]}
      routes={{
        Serviços: '/admin/servicos',
      }}
    />
  );
}