import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createManualCustomer,
  searchCustomers,
  searchCustomersPage,
} from '@/services/customer-api';

import type {
  Customer,
} from '@/types/customer';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

const PAGE_SIZE = 20;

interface Props {
  selectedCustomer: Customer | null;
  onSelect: (customer: Customer) => void;
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Não foi possível concluir a operação.';
}

function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, '');

  if (
    (digits.length === 12 ||
      digits.length === 13) &&
    digits.startsWith('55')
  ) {
    digits = digits.slice(2);
  }

  return digits;
}

function formatPhone(value: string | null) {
  if (!value) return 'Telefone não informado';

  const digits = normalizePhone(value);

  if (digits.length === 11) {
    return (
      `(${digits.slice(0, 2)}) ` +
      `${digits.slice(2, 7)}-` +
      digits.slice(7)
    );
  }

  if (digits.length === 10) {
    return (
      `(${digits.slice(0, 2)}) ` +
      `${digits.slice(2, 6)}-` +
      digits.slice(6)
    );
  }

  return value;
}

export default function CustomerSelector({
  selectedCustomer,
  onSelect,
}: Props) {

  const [customers, setCustomers] =
    useState<Customer[]>([]);

  const [search, setSearch] =
    useState('');

  const [page, setPage] = useState(0);

  const [hasNext, setHasNext] = useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [fullName, setFullName] =
    useState('');

  const [phone, setPhone] =
    useState('');

  const [error, setError] =
    useState('');

  const [formError, setFormError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const [possibleDuplicates, setPossibleDuplicates] =
    useState<Customer[]>([]);

  const [duplicateConfirmed, setDuplicateConfirmed] =
    useState(false);

  const saveLock = useRef(false);

  
useEffect(() => {

  let active = true;

  void reloadKey;

  const timer = setTimeout(() => {

    if (!active) return;

    setLoading(true);
    setError('');

    searchCustomersPage({
      search,
      page,
      pageSize: PAGE_SIZE,
    })

      .then((result) => {

        if (!active) return;

        if (
          result.customers.length === 0 &&
          page > 0
        ) {
          setPage((current) =>
            Math.max(0, current - 1)
          );

          return;
        }

        setCustomers(result.customers);
        setHasNext(result.hasNext);

      })

      .catch((err) => {

        if (!active) return;

        setCustomers([]);
        setHasNext(false);
        setError(getErrorMessage(err));

      })

      .finally(() => {

        if (active) {
          setLoading(false);
        }

      });

  }, 350);

  return () => {
    active = false;
    clearTimeout(timer);
  };

}, [search, page, reloadKey]);


function changeSearch(value: string) {

  if (value === search) return;

  setSearch(value);
  setPage(0);
  setHasNext(false);
  setLoading(true);
  setError('');

}

function previousPage() {

  if (loading || saving || page === 0) {
    return;
  }

  setLoading(true);
  setError('');

  setPage((current) =>
    Math.max(0, current - 1)
  );

}

function nextPage() {

  if (loading || saving || !hasNext) {
    return;
  }

  setLoading(true);
  setError('');

  setPage((current) => current + 1);

}


  function openCreateForm() {

    setFullName('');
    setPhone('');
    setFormError('');
    setSuccess('');
    setPossibleDuplicates([]);
    setDuplicateConfirmed(false);
    setCreating(true);

  }

  function closeCreateForm() {

    if (saveLock.current) return;

    setCreating(false);
    setFormError('');
    setPossibleDuplicates([]);
    setDuplicateConfirmed(false);

  }

  function changeName(value: string) {

    setFullName(value);
    setFormError('');
    setPossibleDuplicates([]);
    setDuplicateConfirmed(false);

  }

  function changePhone(value: string) {

    setPhone(value);
    setFormError('');
    setPossibleDuplicates([]);
    setDuplicateConfirmed(false);

  }

  function selectCustomer(customer: Customer) {

    if (!customer.active || saveLock.current) {
      return;
    }

    onSelect(customer);

    setCreating(false);
    setFormError('');
    setPossibleDuplicates([]);
    setDuplicateConfirmed(false);

  }

  async function handleCreateCustomer() {

    if (saveLock.current) return;

    const name = fullName.trim();
    const digits = normalizePhone(phone);

    setFormError('');
    setSuccess('');

    if (name.length < 3 || name.length > 150) {

      setFormError(
        'Informe um nome entre 3 e 150 caracteres.'
      );

      return;

    }

    if (
      digits.length !== 10 &&
      digits.length !== 11
    ) {

      setFormError(
        'Informe um telefone válido com DDD.'
      );

      return;

    }

    saveLock.current = true;
    setSaving(true);

    try {

      if (!duplicateConfirmed) {

        const matches = await searchCustomers(
          digits,
          100
        );

        const duplicates = matches.filter(
          (customer) =>
            normalizePhone(
              customer.phone ?? ''
            ) === digits
        );

        if (duplicates.length > 0) {

          setPossibleDuplicates(duplicates);

          return;

        }

      }

      const customer =
        await createManualCustomer({
          fullName: name,
          phone: digits,
        });

      onSelect(customer);

      setCreating(false);
      setFullName('');
      setPhone('');
      setSearch('');
      setPossibleDuplicates([]);
      setDuplicateConfirmed(false);

      setSuccess(
        'Cliente cadastrado e selecionado com sucesso.'
      );

      setReloadKey((value) => value + 1);

    } catch (err) {

      setFormError(getErrorMessage(err));

    } finally {

      saveLock.current = false;
      setSaving(false);

    }

  }

  function renderCustomer(customer: Customer) {

    const selected =
      selectedCustomer?.id === customer.id;

    return (
      <Pressable
        key={customer.id}
        disabled={!customer.active || saving}
        style={[
          styles.customerCard,
          selected && styles.selectedCard,
          !customer.active && styles.disabled,
        ]}
        onPress={() => selectCustomer(customer)}
      >

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {customer.full_name
              .trim()
              .charAt(0)
              .toUpperCase()}
          </Text>
        </View>

        <View style={styles.customerContent}>

          <Text style={styles.customerName}>
            {customer.full_name}
          </Text>

          <Text style={styles.muted}>
            {formatPhone(customer.phone)}
          </Text>

          <Text
            style={[
              styles.accountLabel,
              {
                color: customer.profile_id
                  ? GOLD
                  : MUTED,
              },
            ]}
          >
            {customer.profile_id
              ? 'CLIENTE COM CONTA'
              : 'CLIENTE SEM CONTA'}
          </Text>

          {!customer.active && (
            <Text style={styles.error}>
              Cadastro inativo
            </Text>
          )}

        </View>

        <Text
          style={[
            styles.selectionMark,
            selected && styles.selectedMark,
          ]}
        >
          {selected ? '✓' : '○'}
        </Text>

      </Pressable>
    );

  }

  return (
    <View style={styles.container}>

      <Text style={styles.eyebrow}>
        IDENTIFICAÇÃO DO CLIENTE
      </Text>

      <Text style={styles.title}>
        Selecionar cliente
      </Text>

      <Text style={styles.muted}>
        Pesquise um cliente existente ou
        realize um novo cadastro.
      </Text>

      {selectedCustomer && (
        <View style={styles.selectedBox}>

          <Text style={styles.eyebrow}>
            CLIENTE SELECIONADO
          </Text>

          <Text style={styles.customerName}>
            {selectedCustomer.full_name}
          </Text>

          <Text style={styles.muted}>
            {formatPhone(selectedCustomer.phone)}
          </Text>

        </View>
      )}

      {success ? (
        <Text style={styles.success}>
          {success}
        </Text>
      ) : null}

      {creating ? (
        <View style={styles.formCard}>

          <Text style={styles.subtitle}>
            Novo cliente
          </Text>

          <Text style={styles.muted}>
            Cadastre um cliente sem criar
            uma conta de acesso.
          </Text>

          <Text style={styles.label}>
            Nome completo *
          </Text>

          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={changeName}
            editable={!saving}
            maxLength={150}
            placeholder="Nome do cliente"
            placeholderTextColor="#777777"
          />

          <Text style={styles.label}>
            Telefone com DDD *
          </Text>

          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={changePhone}
            editable={!saving}
            keyboardType="phone-pad"
            maxLength={25}
            placeholder="(00) 00000-0000"
            placeholderTextColor="#777777"
          />

          {possibleDuplicates.length > 0 && (
            <View style={styles.warningBox}>

              <Text style={styles.warningTitle}>
                Possível cadastro duplicado
              </Text>

              <Text style={styles.muted}>
                Encontramos clientes com esse
                telefone. Selecione um cadastro
                existente ou confirme que se
                trata de outra pessoa.
              </Text>

              {possibleDuplicates.map(
                renderCustomer
              )}

              <Pressable
                disabled={saving}
                style={styles.outlineButton}
                onPress={() =>
                  setDuplicateConfirmed(
                    (value) => !value
                  )
                }
              >
                <Text style={styles.outlineText}>
                  {duplicateConfirmed
                    ? '✓ É OUTRA PESSOA'
                    : 'CONFIRMAR QUE É OUTRA PESSOA'}
                </Text>
              </Pressable>

            </View>
          )}

          {formError ? (
            <Text style={styles.error}>
              {formError}
            </Text>
          ) : null}

          <Pressable
            disabled={
              saving ||
              (
                possibleDuplicates.length > 0 &&
                !duplicateConfirmed
              )
            }
            style={[
              styles.primaryButton,
              (
                saving ||
                (
                  possibleDuplicates.length > 0 &&
                  !duplicateConfirmed
                )
              ) && styles.disabled,
            ]}
            onPress={() =>
              void handleCreateCustomer()
            }
          >
            {saving ? (
              <ActivityIndicator color={DARK} />
            ) : (
              <Text style={styles.primaryText}>
                SALVAR CLIENTE
              </Text>
            )}
          </Pressable>

          <Pressable
            disabled={saving}
            style={styles.outlineButton}
            onPress={closeCreateForm}
          >
            <Text style={styles.outlineText}>
              VOLTAR
            </Text>
          </Pressable>

        </View>
      ) : (
        <>

          
          <TextInput
            style={styles.input}
            value={search}
            onChangeText={changeSearch}
            placeholder="Pesquisar nome ou telefone..."
            placeholderTextColor="#777777"
            accessibilityLabel="Pesquisar clientes"
          />


          <Pressable
            style={styles.outlineButton}
            onPress={openCreateForm}
          >
            <Text style={styles.outlineText}>
              + CADASTRAR NOVO CLIENTE
            </Text>
          </Pressable>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={GOLD} />
              <Text style={styles.muted}>
                Pesquisando clientes...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.formCard}>

              <Text style={styles.error}>
                {error}
              </Text>

              <Pressable
                style={styles.outlineButton}
                onPress={() => {
                  setLoading(true);
                  setReloadKey(
                    (value) => value + 1
                  );
                }}
              >
                <Text style={styles.outlineText}>
                  TENTAR NOVAMENTE
                </Text>
              </Pressable>

            </View>
          ) : customers.length === 0 ? (
            <View style={styles.formCard}>

              <Text style={styles.subtitle}>
                Nenhum cliente encontrado
              </Text>

              <Text style={styles.muted}>
                Altere a pesquisa ou cadastre
                um novo cliente.
              </Text>

            </View>
          ) : (     
          <View style={styles.customerList}>
            <Text
              style={styles.muted}
              accessibilityLiveRegion="polite"
            >
              Exibindo clientes de{' '}
              {page * PAGE_SIZE + 1}
              {' a '}
              {page * PAGE_SIZE + customers.length}
            </Text>

            {customers.map(renderCustomer)}

            <View style={styles.pagination}>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Página anterior"
                accessibilityState={{
                  disabled: page === 0 || loading || saving,
                }}
                disabled={page === 0 || loading || saving}
                onPress={previousPage}
                style={[
                  styles.outlineButton,
                  styles.paginationButton,
                  (page === 0 || loading || saving) &&
                    styles.disabled,
                ]}
              >
                <Text style={styles.outlineText}>
                  ← ANTERIOR
                </Text>
              </Pressable>

              <Text style={styles.pageIndicator}>
                Página {page + 1}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Próxima página"
                accessibilityState={{
                  disabled: !hasNext || loading || saving,
                }}
                disabled={!hasNext || loading || saving}
                onPress={nextPage}
                style={[
                  styles.outlineButton,
                  styles.paginationButton,
                  (!hasNext || loading || saving) &&
                    styles.disabled,
                ]}
              >
                <Text style={styles.outlineText}>
                  PRÓXIMA →
                </Text>
              </Pressable>

            </View>

          </View>
          )}

        </>
      )}

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    gap: 16,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  title: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '800',
  },

  subtitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '700',
  },

  muted: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    backgroundColor: DARK,
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    minHeight: 48,
    padding: 14,
    fontSize: 14,
  },

  formCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 18,
    gap: 14,
  },

  customerList: {
    gap: 10,
  },

  customerCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  selectedCard: {
    borderColor: GOLD,
    backgroundColor: '#211E18',
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#29251D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: GOLD,
    fontSize: 19,
    fontWeight: '800',
  },

  customerContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  customerName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  accountLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  selectionMark: {
    color: '#555555',
    fontSize: 22,
  },

  selectedMark: {
    color: GOLD,
  },

  selectedBox: {
    backgroundColor: '#211E18',
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 8,
    padding: 16,
    gap: 6,
  },

  primaryButton: {
    minHeight: 46,
    backgroundColor: GOLD,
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

  outlineButton: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  outlineText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  loadingBox: {
    padding: 25,
    alignItems: 'center',
    gap: 12,
  },

  warningBox: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    backgroundColor: DARK,
    padding: 12,
    gap: 12,
  },

  warningTitle: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: '#4ADE80',
    fontSize: 13,
    lineHeight: 20,
  },

pagination: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  paddingTop: 18,
  marginTop: 10,
  borderTopWidth: 1,
  borderTopColor: '#333333',
},

paginationButton: {
  flexGrow: 1,
  minWidth: 100,
  minHeight: 48,
},

pageIndicator: {
  color: LIGHT,
  fontSize: 13,
  fontWeight: '700',
  textAlign: 'center',
},
});