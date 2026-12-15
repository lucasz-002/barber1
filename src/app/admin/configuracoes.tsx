import { useFocusEffect } from 'expo-router';

import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  COLORS,
  styles,
  FinancePage,
  FinanceCard,
  FinanceButton,
  FinanceOptions,
  FinanceLoading,
  FinanceError,
  getErrorMessage,
} from '@/components/finance-ui';

import {
  getEstablishmentSettings,
  updateEstablishmentSettings,
} from '@/services/establishment-api';

import {
  getBookingSettings,
} from '@/services/availability-api';

import type {
  EstablishmentFormData,
} from '@/types/establishment';

type SettingsTab =
  | 'general'
  | 'contact'
  | 'booking';

const TABS: {
  value: SettingsTab;
  label: string;
}[] = [

  { value: 'general', label: 'Geral' },
  { value: 'contact', label: 'Contato' },
  { value: 'booking', label: 'Agendamento' },

];

const INTERVALS = [
  { value: '5', label: '5 min' },
  { value: '10', label: '10 min' },
  { value: '15', label: '15 min' },
  { value: '20', label: '20 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '60 min' },
];

interface FieldProps {

  label: string;
  value: string;

  onChange: (value: string) => void;

  placeholder?: string;
  maxLength?: number;
  numeric?: boolean;
  multiline?: boolean;
  disabled?: boolean;

}

function Field({

  label,
  value,
  onChange,
  placeholder,
  maxLength,
  numeric,
  multiline,
  disabled,

}: FieldProps) {

  return (

    <View style={{ gap: 7 }}>

      <Text style={styles.label}>
        {label}
      </Text>

      <TextInput

        value={value}

        onChangeText={text =>
          onChange(
            numeric
              ? text.replace(/\D/g, '')
              : text
          )
        }

        placeholder={placeholder}

        placeholderTextColor={COLORS.muted}

        maxLength={maxLength}

        editable={!disabled}

        keyboardType={
          numeric ? 'numeric' : 'default'
        }

        multiline={multiline}

        style={[
          styles.input,
          multiline && {
            minHeight: 100,
            textAlignVertical: 'top',
          },
        ]}

      />

    </View>

  );

}

function validateForm(
  form: EstablishmentFormData
): string | null {

  const name = form.business_name.trim();

  if (name.length < 2 || name.length > 100) {
    return 'Informe um nome comercial válido.';
  }

  if (form.description.length > 1000) {
    return 'A descrição deve ter até 1000 caracteres.';
  }

  const whatsapp = form.whatsapp.replace(/\D/g, '');

  if (
    whatsapp &&
    !/^[1-9]\d{9,14}$/.test(whatsapp)
  ) {
    return 'Informe um WhatsApp válido com código do país.';
  }

  const instagram = form.instagram
    .trim()
    .replace(/^@/, '');

  if (
    instagram &&
    !/^[A-Za-z0-9_.]{1,30}$/.test(instagram)
  ) {
    return 'Informe um usuário válido do Instagram.';
  }

  if (
    form.state &&
    !/^[A-Z]{2}$/.test(form.state)
  ) {
    return 'Informe a sigla do estado.';
  }

  if (
    form.postal_code &&
    !/^\d{5}-\d{3}$/.test(form.postal_code)
  ) {
    return 'Informe um CEP válido.';
  }

  const interval = Number(form.slot_interval_minutes);

  const maximum = Number(form.max_advance_days);

  const minimum = Number(form.min_advance_minutes);

  if (
    !form.slot_interval_minutes ||
    !Number.isInteger(interval) ||
    interval < 5 ||
    interval > 60
  ) {
    return 'O intervalo deve ser de 5 a 60 minutos.';
  }

  if (
    !form.max_advance_days ||
    !Number.isInteger(maximum) ||
    maximum < 1 ||
    maximum > 365
  ) {
    return 'A antecedência máxima deve ser de 1 a 365 dias.';
  }

  if (
    !form.min_advance_minutes ||
    !Number.isInteger(minimum) ||
    minimum < 0 ||
    minimum > 1440
  ) {
    return 'A antecedência mínima deve ser de 0 a 1440 minutos.';
  }

  return null;

}

export default function SettingsScreen() {

  const [tab, setTab] =
    useState<SettingsTab>('general');

  const [form, setForm] =
    useState<EstablishmentFormData | null>(null);

  const [original, setOriginal] =
    useState<EstablishmentFormData | null>(null);

  const [timezone, setTimezone] = useState('');

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [loadError, setLoadError] = useState('');

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  const saveLock = useRef(false);

  useFocusEffect(
    useCallback(() => {

      let active = true;

      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setLoadError('');
        setError('');
        setSuccess('');

        try {

          const [establishment, booking] =
            await Promise.all([

              getEstablishmentSettings(),

              getBookingSettings(),

            ]);

          if (!active) return;

          const initial: EstablishmentFormData = {

            business_name:
              establishment.business_name,

            description:
              establishment.description,

            phone:
              establishment.phone ?? '',

            whatsapp:
              establishment.whatsapp ?? '',

            instagram:
              establishment.instagram ?? '',

            address:
              establishment.address ?? '',

            city:
              establishment.city ?? '',

            state:
              establishment.state ?? '',

            postal_code:
              establishment.postal_code ?? '',

            slot_interval_minutes:
              String(booking.slot_interval_minutes),

            max_advance_days:
              String(booking.max_advance_days),

            min_advance_minutes:
              String(booking.min_advance_minutes),

          };

          setForm(initial);
          setOriginal(initial);
          setTimezone(booking.timezone);

        } catch (err) {

          if (active) {
            setLoadError(getErrorMessage(err));
          }

        } finally {

          if (active) setLoading(false);

        }

      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };

    }, [reloadKey])
  );

  function changeField(
    field: keyof EstablishmentFormData,
    value: string
  ) {

    setForm(current =>
      current
        ? { ...current, [field]: value }
        : current
    );

    setSuccess('');
    setError('');

  }

  function discard() {

    if (original) {
      setForm({ ...original });
    }

    setError('');
    setSuccess('');

  }

  async function save() {

    if (!form || saveLock.current) return;

    setError('');
    setSuccess('');

    const validationError = validateForm(form);

    if (validationError) {
      setError(validationError);
      return;
    }

    saveLock.current = true;
    setSaving(true);

    try {

      const normalized = {

        ...form,

        business_name:
          form.business_name.trim(),

        description:
          form.description.trim(),

        phone:
          form.phone.trim(),

        whatsapp:
          form.whatsapp.replace(/\D/g, ''),

        instagram:
          form.instagram.trim().replace(/^@/, ''),

        address:
          form.address.trim(),

        city:
          form.city.trim(),

        state:
          form.state.trim().toUpperCase(),

        postal_code:
          form.postal_code.trim(),

        slot_interval_minutes:
          String(Number(form.slot_interval_minutes)),

        max_advance_days:
          String(Number(form.max_advance_days)),

        min_advance_minutes:
          String(Number(form.min_advance_minutes)),

      };

      await updateEstablishmentSettings(normalized);

      setForm(normalized);
      setOriginal(normalized);

      setSuccess(
        'Configurações salvas com sucesso!'
      );

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setSaving(false);
      saveLock.current = false;

    }

  }

  const changed =
    JSON.stringify(form) !== JSON.stringify(original);

  return (

    <FinancePage

      title="Configurações"

      description="Personalize as informações e as regras de funcionamento do estabelecimento."

    >

      {loading ? (

        <FinanceLoading />

      ) : loadError ? (

        <FinanceError
          message={loadError}
          onRetry={() =>
            setReloadKey(value => value + 1)
          }
        />

      ) : form ? (

        <>

          <FinanceCard>

            <Text style={styles.sectionTitle}>
              Configurações do estabelecimento
            </Text>

            <FinanceOptions
              options={TABS}
              value={tab}
              onChange={setTab}
              disabled={saving}
            />

            <Text style={styles.muted}>

              {changed
                ? 'Existem alterações não salvas.'
                : 'Todas as alterações estão salvas.'}

            </Text>

          </FinanceCard>

          {tab === 'general' && (

            <FinanceCard>

              <Text style={styles.sectionTitle}>
                Identidade comercial
              </Text>

              <Field

                label="Nome do estabelecimento"

                value={form.business_name}

                onChange={value =>
                  changeField('business_name', value)
                }

                maxLength={100}
                disabled={saving}

              />

              <Field

                label="Descrição do estabelecimento"

                value={form.description}

                onChange={value =>
                  changeField('description', value)
                }

                multiline
                maxLength={1000}
                disabled={saving}

              />

              <View style={styles.divider} />

              <Text style={styles.muted}>
                Prévia da identidade comercial
              </Text>

              <View style={{

                backgroundColor: '#0B0B0B',
                borderRadius: 12,
                padding: 25,
                gap: 12,
                alignItems: 'center',

              }}>

                <Text style={{

                  color: COLORS.gold,
                  fontSize: 28,
                  fontWeight: '800',
                  textAlign: 'center',

                }}>

                  {form.business_name || 'BARBER'}

                </Text>

                <Text style={{

                  color: COLORS.muted,
                  textAlign: 'center',
                  lineHeight: 22,

                }}>

                  {form.description}

                </Text>

              </View>

            </FinanceCard>

          )}

          {tab === 'contact' && (

            <>

              <FinanceCard>

                <Text style={styles.sectionTitle}>
                  Contato e redes sociais
                </Text>

                <Field
                  label="Telefone"
                  value={form.phone}
                  onChange={value =>
                    changeField('phone', value)
                  }
                  placeholder="(00) 00000-0000"
                  maxLength={30}
                  disabled={saving}
                />

                <Field
                  label="WhatsApp"
                  value={form.whatsapp}
                  onChange={value =>
                    changeField('whatsapp', value)
                  }
                  placeholder="5581999999999"
                  numeric
                  maxLength={15}
                  disabled={saving}
                />

                <Text style={styles.muted}>
                  Inclua o código do país e o DDD.
                  Para o Brasil, utilize 55.
                </Text>

                <Field
                  label="Instagram"
                  value={form.instagram}
                  onChange={value =>
                    changeField('instagram', value)
                  }
                  placeholder="@estabelecimento"
                  maxLength={31}
                  disabled={saving}
                />

              </FinanceCard>

              <FinanceCard>

                <Text style={styles.sectionTitle}>
                  Localização
                </Text>

                <Field
                  label="Endereço"
                  value={form.address}
                  onChange={value =>
                    changeField('address', value)
                  }
                  placeholder="Rua, número e bairro"
                  maxLength={500}
                  multiline
                  disabled={saving}
                />

                <Field
                  label="Cidade"
                  value={form.city}
                  onChange={value =>
                    changeField('city', value)
                  }
                  maxLength={100}
                  disabled={saving}
                />

                <Field
                  label="Estado"
                  value={form.state}
                  onChange={value =>
                    changeField(
                      'state',
                      value
                        .replace(/[^a-zA-Z]/g, '')
                        .toUpperCase()
                        .slice(0, 2)
                    )
                  }
                  placeholder="UF"
                  maxLength={2}
                  disabled={saving}
                />

                <Field
                  label="CEP"
                  value={form.postal_code}
                  onChange={value => {

                    const digits = value
                      .replace(/\D/g, '')
                      .slice(0, 8);

                    changeField(
                      'postal_code',
                      digits.replace(
                        /^(\d{5})(\d)/,
                        '$1-$2'
                      )
                    );

                  }}
                  placeholder="00000-000"
                  maxLength={9}
                  disabled={saving}
                />

              </FinanceCard>

            </>

          )}

          {tab === 'booking' && (

            <FinanceCard>

              <Text style={styles.sectionTitle}>
                Regras de agendamento
              </Text>

              <Text style={styles.label}>
                Intervalo entre horários disponíveis
              </Text>

              <FinanceOptions
                options={INTERVALS}
                value={form.slot_interval_minutes}
                onChange={value =>
                  changeField(
                    'slot_interval_minutes',
                    value
                  )
                }
                disabled={saving}
              />

              <Field
                label="Intervalo em minutos"
                value={form.slot_interval_minutes}
                onChange={value =>
                  changeField(
                    'slot_interval_minutes',
                    value
                  )
                }
                numeric
                maxLength={2}
                disabled={saving}
              />

              <Text style={styles.muted}>
                Define a frequência dos horários
                oferecidos aos clientes, não a duração
                dos serviços.
              </Text>

              <View style={styles.divider} />

              <Field
                label="Antecedência máxima em dias"
                value={form.max_advance_days}
                onChange={value =>
                  changeField(
                    'max_advance_days',
                    value
                  )
                }
                numeric
                maxLength={3}
                disabled={saving}
              />

              <Text style={styles.muted}>
                Quantidade máxima de dias futuros
                disponíveis para agendamento.
              </Text>

              <Field
                label="Antecedência mínima em minutos"
                value={form.min_advance_minutes}
                onChange={value =>
                  changeField(
                    'min_advance_minutes',
                    value
                  )
                }
                numeric
                maxLength={4}
                disabled={saving}
              />

              <Text style={styles.muted}>
                Tempo mínimo entre a solicitação
                e o início do atendimento.
              </Text>

              <View style={styles.divider} />

              <Text style={styles.label}>
                Fuso horário do estabelecimento
              </Text>

              <Text style={styles.gold}>
                {timezone}
              </Text>

              <Text style={styles.muted}>
                Alterações nas regras não cancelam
                agendamentos já registrados.
              </Text>

            </FinanceCard>

          )}

          <FinanceCard>

            {!!error && (
              <Text style={styles.error}>
                {error}
              </Text>
            )}

            {!!success && (
              <Text style={styles.success}>
                {success}
              </Text>
            )}

            <FinanceButton

              label={
                saving
                  ? 'SALVANDO...'
                  : 'SALVAR ALTERAÇÕES'
              }

              onPress={save}

              disabled={saving || !changed}

            />

            <FinanceButton

              label="DESCARTAR ALTERAÇÕES"

              variant="outline"

              onPress={discard}

              disabled={saving || !changed}

            />

          </FinanceCard>

        </>

      ) : null}

    </FinancePage>

  );

}