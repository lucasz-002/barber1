
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createService,
  getCategories,
  getServices,
  toggleServiceStatus,
  updateService,
} from '@/services/service-api';

import type {
  Category,
  ServiceFormData,
  ServiceWithCategory,
} from '@/types/service';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

export default function AdminServicesScreen() {
  const [services, setServices] = useState<ServiceWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);

  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [active, setActive] = useState(true);

  const loadData = useCallback(async () => {

    try {
      const [servicesData, categoriesData] = await Promise.all([
        getServices(),
        getCategories(),
      ]);
        setError('');

      setServices(servicesData);
      setCategories(categoriesData);
    } catch (err) {
      console.error(err);
      setError('Não foi possível carregar os serviços.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
  let active = true;

  Promise.all([
    getServices(),
    getCategories(),
  ])
    .then(([servicesData, categoriesData]) => {
      if (!active) return;

      setServices(servicesData);
      setCategories(categoriesData);
      setError('');
    })
    .catch((err) => {
      if (!active) return;

      console.error(err);
      setError('Não foi possível carregar os serviços.');
    })
    .finally(() => {
      if (active) {
        setLoading(false);
        setRefreshing(false);
      }
    });

  return () => {
    active = false;
  };
}, []);

  function handleRefresh() {
    setRefreshing(true);
    void loadData();
  }

  function openCreateModal() {
    setEditingId(null);
    setName('');
    setDescription('');
    setCategoryId(
      categories.find((category) => category.active)?.id ?? ''
    );
    setPrice('');
    setDuration('');
    setActive(true);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  function openEditModal(service: ServiceWithCategory) {
    setEditingId(service.id);
    setName(service.name);
    setDescription(service.description ?? '');
    setCategoryId(service.category_id);
    setPrice(Number(service.price).toFixed(2).replace('.', ','));
    setDuration(String(service.duration_minutes));
    setActive(service.active);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  async function handleSave() {
    if (saving) return;

    setFormError('');

    const normalizedPrice = price.trim().replace(',', '.');
    const numericPrice = Number(normalizedPrice);
    const numericDuration = Number(duration.trim());

    if (!name.trim() || !categoryId) {
      setFormError('Preencha o nome e selecione uma categoria.');
      return;
    }

    if (
      !/^\d+(\.\d{1,2})?$/.test(normalizedPrice) ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      numericPrice > 99999999.99
    ) {
      setFormError('Informe um preço válido.');
      return;
    }

    if (
      !/^\d+$/.test(duration.trim()) ||
      !Number.isInteger(numericDuration) ||
      numericDuration <= 0 ||
      numericDuration > 2147483647
    ) {
      setFormError('Informe uma duração válida em minutos.');
      return;
    }

    const payload: ServiceFormData = {
      name: name.trim(),
      description: description.trim() || null,
      category_id: categoryId,
      price: numericPrice,
      duration_minutes: numericDuration,
      active,
    };

    setSaving(true);

    try {
      if (editingId) {
        await updateService(editingId, payload);
      } else {
        await createService(payload);
      }

      setModalVisible(false);

      setSuccess(
        editingId
          ? 'Serviço atualizado com sucesso!'
          : 'Serviço cadastrado com sucesso!'
      );

      await loadData();
    } catch (err) {
      console.error(err);

      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? err.code
          : '';

      setFormError(
        code === '23505'
          ? 'Já existe um serviço com esse nome nesta categoria.'
          : 'Não foi possível salvar o serviço.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(service: ServiceWithCategory) {
    if (changingStatus) return;

    setChangingStatus(true);
    setError('');
    setSuccess('');

    try {
      await toggleServiceStatus(service.id, !service.active);

      setSuccess(
        service.active
          ? 'Serviço desativado com sucesso!'
          : 'Serviço ativado com sucesso!'
      );

      await loadData();
    } catch (err) {
      console.error(err);
      setError('Não foi possível alterar o status do serviço.');
    } finally {
      setChangingStatus(false);
    }
  }

  const filteredServices = services.filter((service) => {
    const matchesSearch = service.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesCategory =
      filter === 'all' || service.category_id === filter;

    return matchesSearch && matchesCategory;
  });

  const activeCount = services.filter(
    (service) => service.active
  ).length;

  const inactiveCount = services.length - activeCount;

  const formCategories = categories.filter(
    (category) => category.active || category.id === categoryId
  );

  function formatPrice(value: number) {
    return Number(value).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={GOLD}
          colors={[GOLD]}
        />
      }
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.replace('/admin')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.replace('/admin')}>
          <Text style={styles.backText}>VOLTAR AO PAINEL</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          PAINEL ADMINISTRATIVO / SERVIÇOS
        </Text>

        <Text style={styles.title}>Gerenciar serviços</Text>

        <Text style={styles.description}>
          Controle os serviços oferecidos pelo estabelecimento.
        </Text>

        <View style={styles.stats}>
          {[
            { label: 'Total de serviços', value: services.length },
            { label: 'Ativos', value: activeCount },
            { label: 'Inativos', value: inactiveCount },
          ].map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statLabel}>{stat.label}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.toolbar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar serviço..."
            placeholderTextColor="#777777"
            value={search}
            onChangeText={setSearch}
          />

          <Pressable
            style={[
              styles.primaryButton,
              (loading || !categories.some((c) => c.active)) &&
                styles.disabled,
            ]}
            disabled={loading || !categories.some((c) => c.active)}
            onPress={openCreateModal}
          >
            <Text style={styles.primaryButtonText}>
              + NOVO SERVIÇO
            </Text>
          </Pressable>
        </View>

        <View style={styles.filters}>
          <Pressable
            style={[
              styles.filterButton,
              filter === 'all' && styles.filterSelected,
            ]}
            onPress={() => setFilter('all')}
          >
            <Text
              style={[
                styles.filterText,
                filter === 'all' && styles.filterTextSelected,
              ]}
            >
              Todos
            </Text>
          </Pressable>

          {categories.map((category) => (
            <Pressable
              key={category.id}
              style={[
                styles.filterButton,
                filter === category.id && styles.filterSelected,
              ]}
              onPress={() => setFilter(category.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === category.id && styles.filterTextSelected,
                ]}
              >
                {category.name}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? (
          <View style={styles.messageBox}>
            <Text style={styles.error}>{error}</Text>

            <Pressable onPress={() => void loadData()}>
              <Text style={styles.gold}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : null}

        {success ? (
          <Text style={styles.success}>{success}</Text>
        ) : null}

        {loading ? (
          <ActivityIndicator
            size="large"
            color={GOLD}
            style={{ marginTop: 35 }}
          />
        ) : filteredServices.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.description}>
              Nenhum serviço encontrado.
            </Text>
          </View>
        ) : (
          <View style={styles.serviceList}>
            {filteredServices.map((service) => (
              <View key={service.id} style={styles.serviceCard}>
                <View style={styles.serviceHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>
                      {service.name}
                    </Text>

                    <Text style={styles.categoryName}>
                      {service.categories?.name ?? 'Sem categoria'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: service.active
                          ? '#163323'
                          : '#303030',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: service.active ? '#86EFAC' : MUTED,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {service.active ? 'ATIVO' : 'INATIVO'}
                    </Text>
                  </View>
                </View>

                {service.description ? (
                  <Text style={styles.serviceDescription}>
                    {service.description}
                  </Text>
                ) : null}

                {service.categories?.active === false ? (
                  <Text style={styles.error}>
                    Categoria inativa
                  </Text>
                ) : null}

                <View style={styles.serviceDetails}>
                  <Text style={styles.servicePrice}>
                    {formatPrice(service.price)}
                  </Text>

                  <Text style={styles.duration}>
                    {service.duration_minutes} min
                  </Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => openEditModal(service)}
                    disabled={changingStatus}
                  >
                    <Text style={styles.secondaryButtonText}>
                      EDITAR
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.statusButton,
                      changingStatus && styles.disabled,
                    ]}
                    disabled={changingStatus}
                    onPress={() => void handleToggle(service)}
                  >
                    <Text style={styles.statusButtonText}>
                      {service.active ? 'DESATIVAR' : 'ATIVAR'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!saving) setModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            style={styles.modal}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.eyebrow}>
              GERENCIAMENTO DE SERVIÇOS
            </Text>

            <Text style={styles.modalTitle}>
              {editingId ? 'Editar serviço' : 'Novo serviço'}
            </Text>

            <Text style={styles.label}>Nome do serviço</Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex.: Corte degradê"
              placeholderTextColor="#777777"
              editable={!saving}
            />

            <Text style={styles.label}>Categoria</Text>

            <View style={styles.filters}>
              {formCategories.map((category) => (
                <Pressable
                  key={category.id}
                  disabled={saving}
                  style={[
                    styles.filterButton,
                    categoryId === category.id && styles.filterSelected,
                  ]}
                  onPress={() => setCategoryId(category.id)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      categoryId === category.id &&
                        styles.filterTextSelected,
                    ]}
                  >
                    {category.name}
                    {!category.active ? ' (inativa)' : ''}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Descrição</Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Descreva o serviço..."
              placeholderTextColor="#777777"
              multiline
              editable={!saving}
            />

            <Text style={styles.label}>Preço (R$)</Text>

            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="40,00"
              placeholderTextColor="#777777"
              keyboardType="decimal-pad"
              editable={!saving}
            />

            <Text style={styles.label}>Duração em minutos</Text>

            <TextInput
              style={styles.input}
              value={duration}
              onChangeText={setDuration}
              placeholder="45"
              placeholderTextColor="#777777"
              keyboardType="number-pad"
              editable={!saving}
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>Serviço ativo</Text>

              <Switch
                value={active}
                onValueChange={setActive}
                disabled={saving}
                trackColor={{
                  false: '#444444',
                  true: GOLD,
                }}
                thumbColor={LIGHT}
              />
            </View>

            {formError ? (
              <Text style={styles.error}>{formError}</Text>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryButton}
                disabled={saving}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.secondaryButtonText}>
                  CANCELAR
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.primaryButton,
                  saving && styles.disabled,
                ]}
                disabled={saving}
                onPress={() => void handleSave()}
              >
                {saving ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    SALVAR SERVIÇO
                  </Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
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
    paddingHorizontal: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },

  logo: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  backText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 25,
    paddingVertical: 40,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
    marginBottom: 12,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 10,
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginVertical: 30,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 140,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 20,
  },

  statLabel: {
    color: MUTED,
    fontSize: 13,
  },

  statValue: {
    color: GOLD,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
  },

  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
    marginBottom: 18,
  },

  searchInput: {
    flexGrow: 1,
    flexBasis: 200,
    minHeight: 48,
    backgroundColor: CARD,
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 6,
    paddingHorizontal: 15,
    fontSize: 14,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 6,
    paddingHorizontal: 20,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },

  primaryButtonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
  },

  disabled: {
    opacity: 0.5,
  },

  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 15,
  },

  filterButton: {
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  filterSelected: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  filterText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '600',
  },

  filterTextSelected: {
    color: DARK,
  },

  serviceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 12,
  },

  serviceCard: {
    flexGrow: 1,
    flexBasis: 300,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 22,
    gap: 12,
  },

  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 19,
    fontWeight: '700',
  },

  categoryName: {
    color: MUTED,
    fontSize: 12,
    marginTop: 5,
  },

  statusBadge: {
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  serviceDescription: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },

  serviceDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#303030',
  },

  servicePrice: {
    color: GOLD,
    fontSize: 22,
    fontWeight: '800',
  },

  duration: {
    color: MUTED,
    fontSize: 13,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  statusButton: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    justifyContent: 'center',
  },

  statusButtonText: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '700',
  },

  empty: {
    alignItems: 'center',
    paddingVertical: 50,
  },

  messageBox: {
    gap: 10,
    marginVertical: 10,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: '#86EFAC',
    fontSize: 13,
    marginVertical: 12,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modal: {
    flexGrow: 0,
    width: '100%',
    maxWidth: 550,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
  },

  modalContent: {
    padding: 25,
  },

  modalTitle: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },

  input: {
    minHeight: 46,
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    color: LIGHT,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    fontSize: 14,
  },

  textArea: {
    minHeight: 85,
    textAlignVertical: 'top',
  },

  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 15,
  },
});
