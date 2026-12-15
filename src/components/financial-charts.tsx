import { DateTime } from 'luxon';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  COLORS,
  styles,
  FinanceCard,
  formatCurrency,
} from '@/components/finance-ui';

import type {
  FinancialDaily,
  FinancialGroup,
} from '@/types/financial-dashboard';

function aggregateDays(items: FinancialDaily[]) {

  if (items.length <= 7) return items;

  const size = Math.ceil(items.length / 7);

  const groups: FinancialDaily[] = [];

  for (let i = 0; i < items.length; i += size) {

    const chunk = items.slice(i, i + size);

    groups.push({

      day: chunk[0].day,

      revenue: chunk.reduce(
        (sum, item) => sum + item.revenue, 0
      ),

      expenses: chunk.reduce(
        (sum, item) => sum + item.expenses, 0
      ),

      reversals: chunk.reduce(
        (sum, item) => sum + item.reversals, 0
      ),

    });

  }

  return groups;

}

export function FinancialMovementChart({
  items,
}: {
  items: FinancialDaily[];
}) {

  const groups = aggregateDays(items);

  const maximum = Math.max(
    1,
    ...groups.map(item =>
      Math.max(
        item.revenue,
        item.expenses,
        item.reversals
      )
    )
  );

  const chartHeight = 150;

  const hasMovements = groups.some(
    item =>
      item.revenue > 0 ||
      item.expenses > 0 ||
      item.reversals > 0
  );

  return (
    <FinanceCard>

      <Text style={styles.sectionTitle}>
        Evolução financeira
      </Text>

      <Text style={styles.muted}>
        Recebimentos, despesas e estornos no período.
      </Text>

      {!hasMovements ? (

        <Text style={styles.center}>
          Nenhuma movimentação registrada.
        </Text>

      ) : (

        <>

          <Text style={styles.muted}>
            Escala máxima: {formatCurrency(maximum)}
          </Text>

          <View style={chartStyles.chart}>

            {groups.map(item => (

              <View
                key={item.day}
                style={chartStyles.column}
              >

                <View style={chartStyles.bars}>

                  <View style={[
                    chartStyles.bar,
                    {
                      backgroundColor: COLORS.gold,
                      height:
                        item.revenue / maximum *
                        chartHeight,
                    },
                  ]} />

                  <View style={[
                    chartStyles.bar,
                    {
                      backgroundColor: COLORS.red,
                      height:
                        item.expenses / maximum *
                        chartHeight,
                    },
                  ]} />

                  <View style={[
                    chartStyles.bar,
                    {
                      backgroundColor: '#60A5FA',
                      height:
                        item.reversals / maximum *
                        chartHeight,
                    },
                  ]} />

                </View>

                <Text style={chartStyles.axisLabel}>
                  {DateTime
                    .fromISO(item.day, { zone: 'UTC' })
                    .toFormat('dd/MM')}
                </Text>

              </View>

            ))}

          </View>

          <View style={chartStyles.legend}>

            {[
              { label: 'Recebimentos', color: COLORS.gold },
              { label: 'Despesas', color: COLORS.red },
              { label: 'Estornos', color: '#60A5FA' },
            ].map(item => (

              <View
                key={item.label}
                style={chartStyles.legendItem}
              >

                <View style={[
                  chartStyles.dot,
                  { backgroundColor: item.color },
                ]} />

                <Text style={styles.muted}>
                  {item.label}
                </Text>

              </View>

            ))}

          </View>

          {items.length > 7 && (
            <Text style={styles.muted}>
              Dias agrupados para facilitar a visualização.
              Cada data indica o início do grupo.
            </Text>
          )}

        </>

      )}

    </FinanceCard>
  );

}

interface RankingProps {

  title: string;

  description?: string;

  items: FinancialGroup[];

  color?: string;

  metric?: 'amount' | 'count';

}

export function FinancialRanking({
  title,
  description,
  items,
  color = COLORS.gold,
  metric = 'amount',
}: RankingProps) {

  const maximum = Math.max(
    1,
    ...items.map(item => item[metric])
  );

  const total = items.reduce(
    (sum, item) => sum + item[metric],
    0
  );

  return (
    <FinanceCard>

      <Text style={styles.sectionTitle}>
        {title}
      </Text>

      {!!description && (
        <Text style={styles.muted}>
          {description}
        </Text>
      )}

      {items.length === 0 && (
        <Text style={styles.center}>
          Nenhum registro encontrado no período.
        </Text>
      )}

      {items.map((item, index) => (

        <View
          key={`${item.id ?? item.name}-${index}`}
          style={chartStyles.rankingItem}
        >

          <View style={styles.row}>

            <Text style={[
              styles.text,
              { flex: 1 },
            ]}>
              {index + 1}. {item.name}
            </Text>

            <Text style={[
              styles.gold,
              { color },
            ]}>
              {metric === 'amount'
                ? formatCurrency(item.amount)
                : item.count}
            </Text>

          </View>

          <View style={chartStyles.track}>

            <View style={[
              chartStyles.fill,
              {
                width:
                  `${item[metric] / maximum * 100}%`,
                backgroundColor: color,
              },
            ]} />

          </View>

          <Text style={styles.muted}>

            {total > 0
              ? (item[metric] / total * 100)
                  .toFixed(1)
                  .replace('.', ',')
              : '0'}% do total

            {' • '}

            {item.count} registros

          </Text>

        </View>

      ))}

    </FinanceCard>
  );

}

const chartStyles = StyleSheet.create({

  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    gap: 5,
  },

  column: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },

  bars: {
    width: '100%',
    maxWidth: 90,
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },

  bar: {
    flex: 1,
    maxWidth: 25,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },

  axisLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  dot: {
    width: 9,
    height: 9,
    borderRadius: 3,
  },

  rankingItem: {
    gap: 8,
    paddingVertical: 6,
  },

  track: {
    height: 7,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },

  fill: {
    height: 7,
    borderRadius: 4,
  },

});