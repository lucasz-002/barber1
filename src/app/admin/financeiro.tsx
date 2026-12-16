import { router } from 'expo-router';
import { Text, View } from 'react-native';

import {
  COLORS,
  styles,
  FinancePage,
  FinanceCard,
  FinanceButton,
  FinanceStat,
  FinanceLoading,
  FinanceError,
  formatCurrency,
} from '@/components/finance-ui';

import {
  FinancialPeriodSelector,
  useFinancialDashboard,
} from '@/components/financial-period';

import {
  FinancialMovementChart,
  FinancialRanking,
} from '@/components/financial-charts';

export default function FinancialScreen() {

  const finance = useFinancialDashboard();

  const summary = finance.data?.summary;

  return (
    <FinancePage
      title="Visão financeira"
      description="Acompanhe as receitas, despesas e resultados do estabelecimento."
    >

      <FinancialPeriodSelector
        period={finance.period}
        range={finance.range}
        timezone={finance.timezone}
        loading={finance.loading}
        onChange={finance.changePeriod}
        onApplyCustom={finance.applyCustomRange}
        onRefresh={finance.refresh}
      />

      <View style={styles.grid}>

        <FinanceButton
          label="PAGAMENTOS"
          variant="outline"
          onPress={() => router.push('/admin/pagamentos')}
        />

        <FinanceButton
          label="DESPESAS"
          variant="outline"
          onPress={() => router.push('/admin/despesas')}
        />

        <FinanceButton
          label="RELATÓRIOS"
          variant="outline"
          onPress={() => router.push('/admin/relatorios')}
        />

        <FinanceButton
          label="HISTÓRICO FINANCEIRO"
          variant="outline"
          onPress={() =>
            router.push('/admin/historico-financeiro')
          }
        />

      </View>

      {finance.loading ? (

        <FinanceLoading />

      ) : finance.error ? (

        <FinanceError
          message={finance.error}
          onRetry={finance.refresh}
        />

      ) : finance.data && summary ? (

        <>

          <Text style={styles.sectionTitle}>
            Resumo financeiro
          </Text>

          <View style={styles.grid}>

            <FinanceStat
              label="Recebimentos brutos"
              value={formatCurrency(
                summary.gross_revenue
              )}
              color={COLORS.green}
            />

            <FinanceStat
              label="Estornos"
              value={formatCurrency(
                summary.reversed_amount
              )}
              color={COLORS.red}
            />

            <FinanceStat
              label="Receita líquida de estornos"
              value={formatCurrency(
                summary.net_revenue
              )}
              color={
                summary.net_revenue >= 0
                  ? COLORS.green
                  : COLORS.red
              }
            />

            <FinanceStat
              label="Despesas pagas"
              value={formatCurrency(
                summary.total_expenses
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

            <FinanceStat
              label="Valores a receber"
              value={formatCurrency(
                summary.pending_amount
              )}
            />

          </View>

          <FinanceCard>

            <Text style={styles.sectionTitle}>
              Resultado do período
            </Text>

            <View style={styles.row}>

              <Text style={styles.muted}>
                Recebimentos
              </Text>

              <Text style={styles.success}>
                + {formatCurrency(
                  summary.gross_revenue
                )}
              </Text>

            </View>

            <View style={styles.row}>

              <Text style={styles.muted}>
                Estornos
              </Text>

              <Text style={styles.error}>
                - {formatCurrency(
                  summary.reversed_amount
                )}
              </Text>

            </View>

            <View style={styles.row}>

              <Text style={styles.muted}>
                Despesas
              </Text>

              <Text style={styles.error}>
                - {formatCurrency(
                  summary.total_expenses
                )}
              </Text>

            </View>

            <View style={styles.divider} />

            <Text style={[
              styles.statValue,
              {
                color: summary.cash_result >= 0
                  ? COLORS.gold
                  : COLORS.red,
              },
            ]}>
              {formatCurrency(summary.cash_result)}
            </Text>

            <Text style={styles.muted}>
              Resultado de caixa do período.
              Não representa necessariamente
              o lucro contábil do estabelecimento.
            </Text>

          </FinanceCard>

          <FinancialMovementChart
            items={finance.data.daily}
          />

          <Text style={styles.sectionTitle}>
            Indicadores operacionais
          </Text>

          <View style={styles.grid}>

            <FinanceStat
              label="Atendimentos concluídos"
              value={summary.completed_count}
            />

            <FinanceStat
              label="Pagamentos registrados"
              value={summary.payment_count}
              color={COLORS.green}
            />

            <FinanceStat
              label="Atendimentos pendentes de pagamento"
              value={summary.pending_count}
            />

            <FinanceStat
              label="Pagamentos estornados"
              value={summary.reversal_count}
              color={COLORS.red}
            />

            <FinanceStat
              label="Valor médio por pagamento"
              value={formatCurrency(
                summary.average_payment
              )}
            />

          </View>

          <FinanceCard>
            <Text style={styles.sectionTitle}>
              Sobre os indicadores
            </Text>

            <Text style={styles.muted}>
              Os recebimentos são contabilizados pela data
              do pagamento, e os estornos pela data em que
              foram registrados.
            </Text>

            <Text style={styles.muted}>
              O ticket médio bruto considera todos os
              pagamentos registrados no período, antes
              da dedução dos estornos.
            </Text>

            <Text style={styles.muted}>
              Os valores a receber consideram os atendimentos
              concluídos, agendados no período selecionado,
              que atualmente não possuem pagamento ativo.
            </Text>

            <Text style={styles.muted}>
              As despesas consideram os registros ativos.
              Alterações ou desativações podem modificar
              os resultados de períodos anteriores.
            </Text>

          </FinanceCard>

          <FinancialRanking
            title="Recebimentos por categoria"
            description="Valores brutos recebidos no período."
            items={finance.data.categories}
          />

          <FinancialRanking
            title="Recebimentos por profissional"
            description="Receita bruta associada aos serviços de cada profissional."
            items={finance.data.professionals}
          />

          <FinanceButton
            label="ACESSAR RELATÓRIOS DETALHADOS"
            onPress={() =>
              router.push('/admin/relatorios')
            }
          />

        </>

      ) : null}

    </FinancePage>
  );

}