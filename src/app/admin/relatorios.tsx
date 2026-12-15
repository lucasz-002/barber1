import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { DateTime } from 'luxon';

import {
  COLORS,
  styles,
  FinancePage,
  FinanceCard,
  FinanceButton,
  FinanceStat,
  FinanceOptions,
  FinanceLoading,
  FinanceError,
  formatCurrency,
} from '@/components/finance-ui';

import {
  FinancialPeriodSelector,
  useFinancialDashboard,
} from '@/components/financial-period';

import {
  FinancialRanking,
  FinancialMovementChart,
} from '@/components/financial-charts';

import {
  PAYMENT_METHOD_LABELS,
  EXPENSE_CATEGORY_LABELS,
} from '@/types/finance';

import type {
  PaymentMethod,
  ExpenseCategory,
} from '@/types/finance';

type ReportType =
  | 'professionals'
  | 'categories'
  | 'services'
  | 'payments'
  | 'expenses'
  | 'movements';

const REPORTS: {
  value: ReportType;
  label: string;
}[] = [

  { value: 'professionals', label: 'Profissionais' },
  { value: 'categories', label: 'Categorias' },
  { value: 'services', label: 'Serviços' },
  { value: 'payments', label: 'Pagamentos' },
  { value: 'expenses', label: 'Despesas' },
  { value: 'movements', label: 'Movimentações' },

];

const PAGE_SIZE = 15;

export default function ReportsScreen() {

  const finance = useFinancialDashboard();

  const [report, setReport] =
    useState<ReportType>('professionals');

  const [page, setPage] = useState(0);

  const data = finance.data;

  const summary = data?.summary;

  const paymentMethods = (
    data?.payment_methods ?? []
  ).map(item => ({

    ...item,

    name:
      PAYMENT_METHOD_LABELS[
        item.name as PaymentMethod
      ] ?? item.name,

  }));

  const expenseCategories = (
    data?.expense_categories ?? []
  ).map(item => ({

    ...item,

    name:
      EXPENSE_CATEGORY_LABELS[
        item.name as ExpenseCategory
      ] ?? item.name,

  }));

  const daily = (data?.daily ?? [])
    .filter(item =>
      item.revenue !== 0 ||
      item.expenses !== 0 ||
      item.reversals !== 0
    )
    .slice()
    .reverse();

  const lastPage = Math.max(
    0,
    Math.ceil(daily.length / PAGE_SIZE) - 1
  );

  const currentPage = Math.min(page, lastPage);

  const visibleDays = daily.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE
  );

  return (
    <FinancePage
      title="Relatórios"
      description="Analise os resultados financeiros e operacionais do estabelecimento."
    >

      <FinancialPeriodSelector
        period={finance.period}
        range={finance.range}
        timezone={finance.timezone}
        loading={finance.loading}
        onChange={value => {
          setPage(0);
          finance.changePeriod(value);
        }}
        onApplyCustom={range => {
          setPage(0);
          finance.applyCustomRange(range);
        }}
        onRefresh={() => {
          setPage(0);
          finance.refresh();
        }}
      />

      <FinanceCard>

        <Text style={styles.sectionTitle}>
          Tipo de relatório
        </Text>

        <FinanceOptions
          options={REPORTS}
          value={report}
          onChange={value => {
            setReport(value);
            setPage(0);
          }}
        />

      </FinanceCard>

      {finance.loading ? (

        <FinanceLoading />

      ) : finance.error ? (

        <FinanceError
          message={finance.error}
          onRetry={finance.refresh}
        />

      ) : data && summary ? (

        <>

          {report === 'professionals' && (

            <>

              <View style={styles.grid}>

                <FinanceStat
                  label="Profissionais com recebimentos"
                  value={data.professionals.length}
                />

                <FinanceStat
                  label="Recebimentos brutos"
                  value={formatCurrency(
                    summary.gross_revenue
                  )}
                  color={COLORS.green}
                />

              </View>

              <FinancialRanking
                title="Recebimentos por profissional"
                description="Valores brutos dos pagamentos recebidos pelos serviços de cada profissional. Não representa salários ou comissões."
                items={data.professionals}
              />

            </>

          )}

          {report === 'categories' && (

            <>

              <View style={styles.grid}>

                <FinanceStat
                  label="Categorias com recebimentos"
                  value={data.categories.length}
                />

                <FinanceStat
                  label="Recebimentos brutos"
                  value={formatCurrency(
                    summary.gross_revenue
                  )}
                />

              </View>

              <FinancialRanking
                title="Recebimentos por categoria"
                description="Distribuição dos recebimentos brutos entre as categorias de serviços."
                items={data.categories}
              />

            </>

          )}

          {report === 'services' && (

            <>

              <View style={styles.grid}>

                <FinanceStat
                  label="Atendimentos concluídos"
                  value={summary.completed_count}
                />

                <FinanceStat
                  label="Tipos de serviços realizados"
                  value={
                    new Set(
                      data.services.map(item => item.id)
                    ).size
                  }
                />

              </View>

              <FinancialRanking
                title="Serviços mais realizados"
                description="Quantidade de atendimentos concluídos, considerando a data agendada."
                items={data.services}
                metric="count"
              />

              <FinancialRanking
                title="Valor dos serviços realizados"
                description="Valor contratado dos atendimentos concluídos, independentemente do pagamento."
                items={data.services
                  .slice()
                  .sort((a, b) => b.amount - a.amount)}
              />

            </>

          )}

          {report === 'payments' && (

            <>

              <View style={styles.grid}>

                <FinanceStat
                  label="Pagamentos registrados"
                  value={summary.payment_count}
                />

                <FinanceStat
                  label="Recebimentos brutos"
                  value={formatCurrency(
                    summary.gross_revenue
                  )}
                  color={COLORS.green}
                />

                <FinanceStat
                  label="Valor médio por pagamento"
                  value={formatCurrency(
                    summary.average_payment
                  )}
                />

                <FinanceStat
                  label="Total de estornos"
                  value={formatCurrency(
                    summary.reversed_amount
                  )}
                  color={COLORS.red}
                />

              </View>

              <FinancialRanking
                title="Formas de pagamento"
                description="Distribuição dos recebimentos brutos por forma de pagamento."
                items={paymentMethods}
              />

              <FinanceButton
                label="GERENCIAR PAGAMENTOS"
                onPress={() =>
                  router.push('/admin/pagamentos')
                }
              />

            </>

          )}

          {report === 'expenses' && (

            <>

              <View style={styles.grid}>

                <FinanceStat
                  label="Despesas pagas"
                  value={formatCurrency(
                    summary.total_expenses
                  )}
                  color={COLORS.red}
                />

                <FinanceStat
                  label="Categorias de despesas"
                  value={expenseCategories.length}
                />

              </View>

              <FinancialRanking
                title="Despesas por categoria"
                description="Distribuição dos gastos ativos e pagos no período."
                items={expenseCategories}
                color={COLORS.red}
              />

              <FinanceButton
                label="GERENCIAR DESPESAS"
                onPress={() =>
                  router.push('/admin/despesas')
                }
              />

            </>

          )}

          {report === 'movements' && (

            <>

              <FinancialMovementChart
                items={data.daily}
              />

              <View style={styles.grid}>

                <FinanceStat
                  label="Recebimentos"
                  value={formatCurrency(
                    summary.gross_revenue
                  )}
                  color={COLORS.green}
                />

                <FinanceStat
                  label="Despesas"
                  value={formatCurrency(
                    summary.total_expenses
                  )}
                  color={COLORS.red}
                />

                <FinanceStat
                  label="Estornos"
                  value={formatCurrency(
                    summary.reversed_amount
                  )}
                  color={COLORS.red}
                />

                <FinanceStat
                  label="Resultado de caixa"
                  value={formatCurrency(
                    summary.cash_result
                  )}
                  color={
                    summary.cash_result >= 0
                      ? COLORS.gold
                      : COLORS.red
                  }
                />

              </View>

              <Text style={styles.sectionTitle}>
                Movimentações por dia
              </Text>

              {visibleDays.length === 0 && (

                <FinanceCard>
                  <Text style={styles.center}>
                    Nenhuma movimentação no período.
                  </Text>
                </FinanceCard>

              )}

              {visibleDays.map(item => {

                const balance =
                  item.revenue
                  - item.expenses
                  - item.reversals;

                return (

                  <FinanceCard key={item.day}>

                    <Text style={styles.sectionTitle}>
                      {DateTime
                        .fromISO(
                          item.day,
                          { zone: 'UTC' }
                        )
                        .toFormat('dd/MM/yyyy')}
                    </Text>

                    <View style={styles.row}>

                      <Text style={styles.muted}>
                        Recebimentos
                      </Text>

                      <Text style={styles.success}>
                        + {formatCurrency(item.revenue)}
                      </Text>

                    </View>

                    <View style={styles.row}>

                      <Text style={styles.muted}>
                        Despesas
                      </Text>

                      <Text style={styles.error}>
                        - {formatCurrency(item.expenses)}
                      </Text>

                    </View>

                    <View style={styles.row}>

                      <Text style={styles.muted}>
                        Estornos
                      </Text>

                      <Text style={styles.error}>
                        - {formatCurrency(item.reversals)}
                      </Text>

                    </View>

                    <View style={styles.divider} />

                    <View style={styles.row}>

                      <Text style={styles.text}>
                        Resultado
                      </Text>

                      <Text style={[
                        styles.gold,
                        {
                          color: balance >= 0
                            ? COLORS.gold
                            : COLORS.red,
                        },
                      ]}>
                        {formatCurrency(balance)}
                      </Text>

                    </View>

                  </FinanceCard>

                );

              })}

              <View style={styles.pagination}>

                <FinanceButton
                  label="ANTERIOR"
                  variant="outline"
                  disabled={currentPage === 0}
                  onPress={() =>
                    setPage(currentPage - 1)
                  }
                />

                <Text style={styles.muted}>
                  {currentPage + 1} / {lastPage + 1}
                </Text>

                <FinanceButton
                  label="PRÓXIMA"
                  variant="outline"
                  disabled={currentPage >= lastPage}
                  onPress={() =>
                    setPage(currentPage + 1)
                  }
                />

              </View>

            </>

          )}

        </>

      ) : null}

      <FinanceButton
        label="VOLTAR AO FINANCEIRO"
        variant="outline"
        onPress={() => router.push('/admin/financeiro')}
      />

    </FinancePage>
  );

}