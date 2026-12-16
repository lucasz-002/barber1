import { useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';
const RED = '#F87171';

interface Props {
  busy: boolean;
  pending: boolean;
  message?: string;
  onRecover: () => void;
  onDiscard: () => void;
}

export default function BookingRecoveryCard({
  busy,
  pending,
  message,
  onRecover,
  onDiscard,
}: Props) {

  const [confirming, setConfirming] =
    useState(false);

  return (
    <View style={styles.card}>

      <Text style={styles.eyebrow}>
        SEGURANÇA DA RESERVA
      </Text>

      <Text style={styles.title}>
        {pending
          ? 'Solicitação pendente'
          : 'Recuperar agendamento'}
      </Text>

      <Text style={styles.description}>
        {pending
          ? 'Consulte novamente ou descarte a solicitação anterior para iniciar outra reserva.'
          : 'Caso uma confirmação tenha sido interrompida, consulte sua solicitação anterior.'}
      </Text>

      {message ? (
        <Text style={styles.message}>
          {message}
        </Text>
      ) : null}

      <Pressable
        disabled={busy}
        style={[
          styles.primaryButton,
          busy && styles.disabled,
        ]}
        onPress={() => {
          setConfirming(false);
          onRecover();
        }}
      >
        {busy ? (
          <ActivityIndicator color={DARK} />
        ) : (
          <Text style={styles.primaryText}>
            CONSULTAR SOLICITAÇÃO
          </Text>
        )}
      </Pressable>

      {pending && !confirming && (
        <Pressable
          disabled={busy}
          style={[
            styles.dangerButton,
            busy && styles.disabled,
          ]}
          onPress={() => setConfirming(true)}
        >
          <Text style={styles.dangerText}>
            DESCARTAR SOLICITAÇÃO
          </Text>
        </Pressable>
      )}

      {pending && confirming && (
        <View style={styles.confirmation}>

          <Text style={styles.title}>
            Confirmar descarte?
          </Text>

          <Text style={styles.description}>
            A solicitação anterior será invalidada.
            Nenhum agendamento já registrado será
            cancelado.
          </Text>

          <Pressable
            disabled={busy}
            style={[
              styles.dangerButton,
              busy && styles.disabled,
            ]}
            onPress={() => {
              setConfirming(false);
              onDiscard();
            }}
          >
            <Text style={styles.dangerText}>
              SIM, DESCARTAR
            </Text>
          </Pressable>

          <Pressable
            disabled={busy}
            style={styles.outlineButton}
            onPress={() => setConfirming(false)}
          >
            <Text style={styles.outlineText}>
              VOLTAR
            </Text>
          </Pressable>

        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 20,
    gap: 14,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  title: {
    color: LIGHT,
    fontSize: 20,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 21,
  },

  message: {
    color: GOLD,
    fontSize: 13,
    lineHeight: 20,
  },

  primaryButton: {
    backgroundColor: GOLD,
    minHeight: 48,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  dangerButton: {
    borderWidth: 1,
    borderColor: RED,
    borderRadius: 6,
    minHeight: 48,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dangerText: {
    color: RED,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },

  outlineButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  outlineText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '800',
  },

  confirmation: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 6,
    padding: 16,
    gap: 12,
  },

  disabled: {
    opacity: 0.4,
  },

});