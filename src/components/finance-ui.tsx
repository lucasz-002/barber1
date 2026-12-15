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

export const COLORS = {
  gold: '#C8A45D',
  dark: '#0B0B0B',
  card: '#171717',
  light: '#F3EFE7',
  muted: '#AAAAAA',
  border: '#333333',
  green: '#4ADE80',
  red: '#F87171',
};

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
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.container}>

        <View style={styles.row}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>

          <Pressable
            onPress={() => router.replace('/admin')}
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

        <Text style={styles.title}>{title}</Text>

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
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'outline' && styles.outline,
        variant === 'danger' && styles.danger,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.dark} />
      ) : (
        <Text style={[
          styles.buttonText,
          variant === 'outline' && styles.gold,
          variant === 'danger' && styles.error,
        ]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function FinanceCard({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      {children}
    </View>
  );
}

export function FinanceStat({
  label,
  value,
  color = COLORS.gold,
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <View style={styles.stat}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>
        {value}
      </Text>
    </View>
  );
}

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
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!saving) onClose();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modalContent}
          >
            <View style={styles.row}>

              <Text style={styles.sectionTitle}>
                {title}
              </Text>

              <Pressable
                disabled={saving}
                onPress={onClose}
              >
                <Text style={styles.close}>×</Text>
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
      {options.map(option => (
        <Pressable
          key={option.value}
          disabled={disabled}
          onPress={() => onChange(option.value)}
          style={[
            styles.option,
            value === option.value &&
              styles.activeOption,
          ]}
        >
          <Text style={[
            styles.muted,
            value === option.value && styles.gold,
          ]}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function FinanceLoading() {
  return (
    <FinanceCard>
      <ActivityIndicator
        size="large"
        color={COLORS.gold}
      />
      <Text style={styles.center}>
        Carregando informações...
      </Text>
    </FinanceCard>
  );
}

export function FinanceError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <FinanceCard>
      <Text style={styles.error}>{message}</Text>

      <FinanceButton
        label="TENTAR NOVAMENTE"
        onPress={onRetry}
      />
    </FinanceCard>
  );
}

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

      <Text style={styles.muted}>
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
    maxWidth: 1100,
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
  link: {
    color: COLORS.gold,
    fontSize: 11,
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
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    backgroundColor: COLORS.dark,
    color: COLORS.light,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    minHeight: 48,
    padding: 12,
    fontSize: 14,
  },
  textarea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 18,
    gap: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  stat: {
    flex: 1,
    minWidth: 135,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 18,
    gap: 8,
  },
  statValue: {
    fontSize: 25,
    fontWeight: '900',
  },
  button: {
    minHeight: 44,
    padding: 14,
    borderRadius: 6,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: COLORS.dark,
    fontSize: 11,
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
    opacity: 0.4,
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
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  activeOption: {
    borderColor: COLORS.gold,
    backgroundColor: '#29251D',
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
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalContent: {
    padding: 20,
    gap: 16,
  },
  close: {
    color: COLORS.gold,
    fontSize: 30,
  },
  center: {
    color: COLORS.muted,
    textAlign: 'center',
  },
  footer: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 24,
  },
});