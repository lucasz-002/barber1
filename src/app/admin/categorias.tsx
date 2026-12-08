
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createCategory,
  getCategories,
  toggleCategoryStatus,
  updateCategory,
} from '@/services/category-api';

import type {
  Category,
  CategoryFormData,
} from '@/types/service';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

function generateSlug(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminCategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);

  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);

  useEffect(() => {
    let mounted = true;

    getCategories()
      .then((data) => {
        if (!mounted) return;

        setCategories(data);
        setError('');
      })
      .catch((err) => {
        if (!mounted) return;

        console.error(err);
        setError('Não foi possível carregar as categorias.');
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  async function loadCategories() {
    try {
      const data = await getCategories();

      setCategories(data);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Não foi possível atualizar as categorias.');
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setActive(true);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  function openEditModal(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description ?? '');
    setActive(category.active);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  function handleNameChange(value: string) {
    setName(value);

    if (!editingId) {
      setSlug(generateSlug(value));
    }
  }

  async function handleSave() {
    if (saving) return;

    setFormError('');

    if (name.trim().length < 3) {
      setFormError(
        'O nome deve possuir pelo menos 3 caracteres.'
      );
      return;
    }

    if (slug.trim() === 'bebidas') {
        setFormError(
    'Bebidas pertence ao módulo de produtos e vendas.'
    );
        return;
    }

    const payload: CategoryFormData = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      active,
    };

    setSaving(true);

    try {
      if (editingId) {
        await updateCategory(editingId, {
          name: payload.name,
          description: payload.description,
          active: payload.active,
        });
      } else {
        await createCategory(payload);
      }

      setModalVisible(false);

      setSuccess(
        editingId
          ? 'Categoria atualizada com sucesso!'
          : 'Categoria cadastrada com sucesso!'
      );

      await loadCategories();
    } catch (err) {
      console.error(err);

      const code =
        typeof err === 'object' &&
        err !== null &&
        'code' in err
          ? err.code
          : '';

      setFormError(
        code === '23505'
          ? 'Já existe uma categoria com esse identificador.'
          : 'Não foi possível salvar a categoria.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(category: Category) {
    if (changingStatus) return;

    setChangingStatus(true);
    setError('');
    setSuccess('');

    try {
      await toggleCategoryStatus(
        category.id,
        !category.active
      );

      setSuccess(
        category.active
          ? 'Categoria desativada com sucesso!'
          : 'Categoria ativada com sucesso!'
      );

      await loadCategories();
    } catch (err) {
      console.error(err);

      setError(
        'Não foi possível alterar o status da categoria.'
      );
    } finally {
      setChangingStatus(false);
    }
  }

  const filteredCategories = categories.filter(
    (category) =>
      category.name
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

  const activeCount = categories.filter(
    (category) => category.active
  ).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.replace('/admin')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.replace('/admin')}>
          <Text style={styles.backText}>
            VOLTAR AO PAINEL
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          PAINEL ADMINISTRATIVO / CATEGORIAS
        </Text>

        <Text style={styles.title}>
          Gerenciar categorias
        </Text>

        <Text style={styles.description}>
          Organize os serviços oferecidos pelo estabelecimento.
        </Text>

        <View style={styles.stats}>
          {[
            {
              label: 'Total de categorias',
              value: categories.length,
            },
            {
              label: 'Ativas',
              value: activeCount,
            },
            {
              label: 'Inativas',
              value: categories.length - activeCount,
            },
          ].map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statLabel}>
                {stat.label}
              </Text>

              <Text style={styles.statValue}>
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.toolbar}>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar categoria..."
            placeholderTextColor="#777777"
          />

          <Pressable
            style={[
              styles.primaryButton,
              (loading || saving || changingStatus) &&
                styles.disabled,
            ]}
            disabled={loading || saving || changingStatus}
            onPress={openCreateModal}
          >
            <Text style={styles.primaryButtonText}>
              + NOVA CATEGORIA
            </Text>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.messageBox}>
            <Text style={styles.error}>{error}</Text>

            <Pressable onPress={() => void loadCategories()}>
              <Text style={styles.gold}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : null}

        {success ? (
          <Text style={styles.success}>{success}</Text>
        ) : null}

        {loading ? (
          <ActivityIndicator
            color={GOLD}
            size="large"
            style={{ marginTop: 30 }}
          />
        ) : filteredCategories.length === 0 ? (
          <Text style={styles.description}>
            Nenhuma categoria encontrada.
          </Text>
        ) : (
          <View style={styles.categoryList}>
            {filteredCategories.map((category) => (
              <View
                key={category.id}
                style={styles.categoryCard}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.categoryName}>
                      {category.name}
                    </Text>

                    <Text style={styles.slug}>
                      {category.slug}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.status,
                      {
                        color: category.active
                          ? '#86EFAC'
                          : MUTED,
                      },
                    ]}
                  >
                    {category.active ? 'ATIVA' : 'INATIVA'}
                  </Text>
                </View>

                <Text style={styles.description}>
                  {category.description || 'Sem descrição.'}
                </Text>

                {!category.active ? (
                  <Text style={styles.warning}>
                    Os serviços desta categoria não estão
                    disponíveis para os clientes.
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  <Pressable
                    style={styles.secondaryButton}
                    disabled={changingStatus || saving}
                    onPress={() => openEditModal(category)}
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
                    disabled={changingStatus || saving}
                    onPress={() => void handleToggle(category)}
                  >
                    <Text style={styles.statusButtonText}>
                      {category.active
                        ? 'DESATIVAR'
                        : 'ATIVAR'}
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
              GERENCIAMENTO DE CATEGORIAS
            </Text>

            <Text style={styles.modalTitle}>
              {editingId
                ? 'Editar categoria'
                : 'Nova categoria'}
            </Text>

            <Text style={styles.label}>
              Nome da categoria
            </Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={handleNameChange}
              placeholder="Ex.: Tratamentos capilares"
              placeholderTextColor="#777777"
              editable={!saving}
            />

            <Text style={styles.label}>
              Identificador (slug)
            </Text>

            <TextInput
              style={[styles.input, styles.readOnly]}
              value={slug}
              editable={false}
              placeholder="Gerado automaticamente"
              placeholderTextColor="#777777"
            />

            <Text style={styles.helperText}>
              O identificador é definido na criação e
              permanece fixo nas edições.
            </Text>

            <Text style={styles.label}>Descrição</Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Descreva a categoria..."
              placeholderTextColor="#777777"
              multiline
              editable={!saving}
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>
                Categoria ativa
              </Text>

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

            {!active ? (
              <Text style={styles.warning}>
                Desativar esta categoria ocultará seus
                serviços do catálogo público.
              </Text>
            ) : null}

            {formError ? (
              <Text style={styles.error}>
                {formError}
              </Text>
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
                    SALVAR CATEGORIA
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
    alignItems: 'center',
    gap: 12,
    marginBottom: 25,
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

  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  categoryCard: {
    flexGrow: 1,
    flexBasis: 300,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 22,
    gap: 15,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  categoryName: {
    color: LIGHT,
    fontSize: 20,
    fontWeight: '700',
  },

  slug: {
    color: MUTED,
    fontSize: 12,
    marginTop: 5,
  },

  status: {
    fontSize: 11,
    fontWeight: '800',
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#303030',
    paddingTop: 15,
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusButtonText: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '700',
  },

  messageBox: {
    gap: 10,
    marginBottom: 15,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  warning: {
    color: '#FBBF24',
    fontSize: 12,
    lineHeight: 20,
  },

  success: {
    color: '#86EFAC',
    fontSize: 13,
    marginBottom: 20,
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
    marginBottom: 25,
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

  readOnly: {
    color: MUTED,
    opacity: 0.7,
  },

  helperText: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -10,
    marginBottom: 18,
  },

  textArea: {
    minHeight: 100,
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
    marginTop: 25,
  },
});
