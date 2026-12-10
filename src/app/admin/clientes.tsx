import { router } from 'expo-router';

import { useState } from 'react';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import CustomerSelector
  from '@/components/customer-selector';

import type {
  Customer,
} from '@/types/customer';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

export default function AdminCustomersScreen() {

  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.header}>

        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.logo}>
            BARBER
            <Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.link}>
            VOLTAR AO PAINEL
          </Text>
        </Pressable>

      </View>

      <View style={styles.content}>

        <Text style={styles.eyebrow}>
          GESTÃO DE CLIENTES
        </Text>

        <Text style={styles.title}>
          Clientes
        </Text>

        <Text style={styles.description}>
          Consulte e cadastre os clientes
          do estabelecimento.
        </Text>

        <View style={styles.divider} />

        <CustomerSelector
          selectedCustomer={selectedCustomer}
          onSelect={setSelectedCustomer}
        />

      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  scrollContent: {
    flexGrow: 1,
  },

  header: {
    minHeight: 76,
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 15,
  },

  logo: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  link: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
  },

  content: {
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
    padding: 20,
    gap: 18,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 6,
  },

});