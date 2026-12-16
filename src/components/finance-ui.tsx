import { router } from 'expo-router';
import type { ReactNode } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  BARBER_COLORS,
  LAYOUT,
  RADIUS,
} from '@/constants/barber-theme';

import {
  useResponsive,
} from '@/hooks/use-responsive';

export const COLORS = BARBER_COLORS;

export function formatCurrency(value: number) {

  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

}

export function getErrorMessage(error: unknown) {

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Não foi possível realizar a operação.';

}

// ==============================
// PÁGINA FINANCEIRA
// ==============================

interface PageProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function FinancePage({
  title,
  description,
  children,
}: PageProps) {

  const responsive = useResponsive();

  return (

    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingHorizontal:
            responsive.horizontalPadding,

          paddingVertical:
            responsive.isMobile ? 16 : 28,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.container}>

        <View style={styles.row}>

          <Text style={[
            styles.logo,
            {
              fontSize:
                responsive.isMobile ? 23 : 28,
            },
          ]}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar ao painel administrativo"
            onPress={() => router.replace('/admin')}
            style={({ pressed }) => [
              styles.headerAction,
              pressed && styles.pressed,
            ]}
          >

            <Text style={styles.link}>
              VOLTAR AO PAINEL
            </Text>

          </Pressable>

        </View>

        <View style={styles.divider} />

        <Text style={styles.eyebrow}>
          ADMINISTRADOR • FINANCEIRO
        </Text>

        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            {
              fontSize: responsive.titleSize,
            },
          ]}
        >
          {title}
        </Text>

        <Text style={styles.muted}>
          {description}
        </Text>

        {children}

        <Text style={styles.footer}>
          BARBER — Gestão financeira
        </Text>

      </View>

    </ScrollView>

  );

}

// ==============================
// BOTÕES
// ==============================

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}

export function FinanceButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: ButtonProps) {

  const unavailable = disabled || loading;

  const indicatorColor =
    variant === 'danger'
      ? COLORS.red
      : variant === 'outline'
        ? COLORS.gold
        : COLORS.dark;

  return (

    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{
        disabled: unavailable,
        busy: loading,
      }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [

        styles.button,

        variant === 'outline' &&
          styles.outline,

        variant === 'danger' &&
          styles.danger,

        unavailable &&
          styles.disabled,

        pressed &&
          !unavailable &&
          styles.pressed,

      ]}
    >

      {loading ? (

        <ActivityIndicator
          color={indicatorColor}
        />

      ) : (

        <Text style={[

          styles.buttonText,

          variant === 'outline' &&
            styles.gold,

          variant === 'danger' &&
            styles.error,

        ]}>
          {label}
        </Text>

      )}

    </Pressable>

  );

}

// ==============================
// CARDS
// ==============================

export function FinanceCard({
  children,
}: {
  children: ReactNode;
}) {

  const { isMobile } = useResponsive();

  return (

    <View style={[
      styles.card,
      {
        padding: isMobile ? 14 : 20,
      },
    ]}>

      {children}

    </View>

  );

}

// ==============================
// INDICADORES FINANCEIROS
// ==============================

export function FinanceStat({
  label,
  value,
  color = COLORS.gold,
}: {
  label: string;
  value: string | number;
  color?: string;
}) {

  const responsive = useResponsive();

  const singleColumn =
    responsive.width < 400 ||
    responsive.fontScale > 1.3;

  return (

    <View style={[

      styles.stat,

      singleColumn
        ? {
            flexBasis: '100%',
            minWidth: 0,
          }
        : {
            flexBasis: 150,
            minWidth: 150,
          },

      {
        padding:
          responsive.isMobile ? 14 : 18,
      },

    ]}>

      <Text style={styles.muted}>
        {label}
      </Text>

      <Text style={[
        styles.statValue,
        {
          color,

          fontSize:
            responsive.isMobile ? 23 : 26,
        },
      ]}>

        {value}

      </Text>

    </View>

  );

}

// ==============================
// MODAIS
// ==============================

interface ModalProps {
  visible: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  saving?: boolean;
}

export function FinanceModal({
  visible,
  title,
  children,
  onClose,
  saving = false,
}: ModalProps) {

  const { isMobile } = useResponsive();

  return (

    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!saving) onClose();
      }}
    >

      <View style={[
        styles.overlay,
        {
          padding: isMobile ? 12 : 24,
        },
      ]}>

        <View
          accessibilityViewIsModal
          style={[
            styles.modal,
            {
              maxHeight:
                isMobile ? '94%' : '90%',
            },
          ]}
        >

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.modalContent,
              {
                padding: isMobile ? 16 : 24,
              },
            ]}
          >

            <View style={styles.row}>

              <Text
                accessibilityRole="header"
                style={[
                  styles.sectionTitle,
                  { flex: 1 },
                ]}
              >
                {title}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar janela"
                accessibilityState={{
                  disabled: saving,
                }}
                disabled={saving}
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeButton,
                  saving && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >

                <Text style={styles.close}>
                  ×
                </Text>

              </Pressable>

            </View>

            <View style={styles.divider} />

            {children}

          </ScrollView>

        </View>

      </View>

    </Modal>

  );

}

// ==============================
// OPÇÕES E FILTROS
// ==============================

export function FinanceOptions<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {

  return (

    <View style={styles.options}>

      {options.map(option => {

        const selected =
          value === option.value;

        return (

          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{
              selected,
              disabled,
            }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [

              styles.option,

              selected &&
                styles.activeOption,

              disabled &&
                styles.disabled,

              pressed &&
                !disabled &&
                styles.pressed,

            ]}
          >

            <Text style={[
              styles.muted,
              selected && styles.gold,
              { textAlign: 'center' },
            ]}>

              {option.label}

            </Text>

          </Pressable>

        );

      })}

    </View>

  );

}

// ==============================
// CARREGAMENTO
// ==============================

export function FinanceLoading() {

  return (

    <FinanceCard>

      <ActivityIndicator
        size="large"
        color={COLORS.gold}
        accessibilityLabel="Carregando informações"
      />

      <Text
        accessibilityLiveRegion="polite"
        style={styles.center}
      >
        Carregando informações...
      </Text>

    </FinanceCard>

  );

}

// ==============================
// ERROS
// ==============================

export function FinanceError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {

  return (

    <FinanceCard>

      <Text
        accessibilityRole="header"
        style={styles.sectionTitle}
      >
        Não foi possível carregar
      </Text>

      <Text
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={styles.error}
      >
        {message}
      </Text>

      <FinanceButton
        label="TENTAR NOVAMENTE"
        onPress={onRetry}
      />

    </FinanceCard>

  );

}

// ==============================
// PAGINAÇÃO
// ==============================

export function FinancePagination({
  page,
  hasNext,
  onChange,
  disabled = false,
}: {
  page: number;
  hasNext: boolean;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {

  return (

    <View style={styles.pagination}>

      <FinanceButton
        label="ANTERIOR"
        variant="outline"
        disabled={disabled || page === 0}
        onPress={() => onChange(page - 1)}
      />

      <Text
        accessibilityLiveRegion="polite"
        style={styles.muted}
      >
        Página {page + 1}
      </Text>

      <FinanceButton
        label="PRÓXIMA"
        variant="outline"
        disabled={disabled || !hasNext}
        onPress={() => onChange(page + 1)}
      />

    </View>

  );

}

// ==============================
// ESTILOS COMPARTILHADOS
// ==============================

export const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },

  content: {
    padding: 20,
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: LAYOUT.maxFinancialWidth,
    alignSelf: 'center',
    gap: 18,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },

  logo: {
    color: COLORS.light,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
  },

  gold: {
    color: COLORS.gold,
    fontWeight: '800',
  },

  headerAction: {
    minHeight: LAYOUT.minTouchSize,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },

  link: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  eyebrow: {
    color: COLORS.gold,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '800',
  },

  title: {
    color: COLORS.light,
    fontSize: 32,
    fontWeight: '900',
  },

  sectionTitle: {
    color: COLORS.light,
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },

  muted: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
  },

  text: {
    color: COLORS.light,
    fontSize: 14,
    lineHeight: 22,
  },

  label: {
    color: COLORS.light,
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    backgroundColor: COLORS.dark,
    color: COLORS.light,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    minHeight: LAYOUT.minTouchSize,
    padding: 12,
    fontSize: 16,
  },

  textarea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },

  card: {
    minWidth: 0,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 18,
    gap: 14,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  stat: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 135,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 18,
    gap: 8,
  },

  statValue: {
    fontSize: 25,
    fontWeight: '900',
    flexShrink: 1,
  },

  button: {
    minHeight: LAYOUT.minTouchSize,
    minWidth: LAYOUT.minTouchSize,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: COLORS.dark,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.gold,
  },

  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.red,
  },

  disabled: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.75,
  },

  error: {
    color: COLORS.red,
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: COLORS.green,
    fontSize: 13,
    lineHeight: 20,
  },

  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  option: {
    minHeight: LAYOUT.minTouchSize,
    minWidth: LAYOUT.minTouchSize,
    maxWidth: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  activeOption: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.selected,
  },

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },

  modal: {
    width: '100%',
    maxWidth: LAYOUT.maxModalWidth,
    maxHeight: '90%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },

  modalContent: {
    padding: 20,
    gap: 16,
  },

  closeButton: {
    minWidth: LAYOUT.minTouchSize,
    minHeight: LAYOUT.minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
  },

  close: {
    color: COLORS.gold,
    fontSize: 30,
  },

  center: {
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
  },

  footer: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 24,
  },

});