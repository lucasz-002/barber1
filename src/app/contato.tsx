import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  useEstablishment,
} from '@/hooks/use-establishment';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface ContactCardProps {

  number: string;
  title: string;
  description: string;
  action: string;
  url: string | null;
  onOpen: (url: string) => void;

}

function ContactCard({

  number,
  title,
  description,
  action,
  url,
  onOpen,

}: ContactCardProps) {

  return (

    <View style={styles.card}>

      <Text style={styles.number}>
        {number}
      </Text>

      <Text style={styles.cardTitle}>
        {title}
      </Text>

      <Text style={styles.description}>
        {description}
      </Text>

      <Pressable

        disabled={!url}

        onPress={() => {
          if (url) onOpen(url);
        }}

        style={[
          styles.outlineButton,
          !url && styles.disabled,
        ]}

      >

        <Text style={styles.outlineText}>

          {url ? action : 'INDISPONÍVEL'}

        </Text>

      </Pressable>

    </View>

  );

}

export default function ContactScreen() {

  const { width } = useWindowDimensions();

  const wide = width >= 850;

  const {

    establishment,
    loading,
    error,
    refresh,

    fullAddress,
    whatsappUrl,
    instagramUrl,
    phoneUrl,
    mapsUrl,

  } = useEstablishment();

  const [linkError, setLinkError] = useState('');

  async function openLink(url: string) {

    setLinkError('');

    try {

      await Linking.openURL(url);

    } catch {

      setLinkError(
        'Não foi possível abrir este contato.'
      );

    }

  }

  const contacts = [

    {

      number: '01',

      title: 'WhatsApp',

      description:
        establishment.whatsapp
          ? `+${establishment.whatsapp}`
          : 'Contato ainda não informado.',

      action: 'INICIAR CONVERSA',

      url: whatsappUrl,

    },

    {

      number: '02',

      title: 'Instagram',

      description:
        establishment.instagram
          ? `@${establishment.instagram}`
          : 'Perfil ainda não informado.',

      action: 'ACESSAR INSTAGRAM',

      url: instagramUrl,

    },

    {

      number: '03',

      title: 'Telefone',

      description:
        establishment.phone ??
        'Telefone ainda não informado.',

      action: 'LIGAR AGORA',

      url: phoneUrl,

    },

    {

      number: '04',

      title: 'Localização',

      description:
        fullAddress ||
        'Endereço ainda não informado.',

      action: 'ABRIR NO MAPA',

      url: mapsUrl,

    },

  ];

  return (

    <ScrollView

      style={styles.screen}

      contentContainerStyle={styles.container}

    >

      <View style={styles.content}>

        <View style={styles.header}>

          <Pressable onPress={() => router.push('/')}>

            <Text style={styles.logo}>

              {establishment.business_name}

              <Text style={{ color: GOLD }}>.</Text>

            </Text>

          </Pressable>

          <Pressable onPress={() => router.push('/')}>

            <Text style={styles.back}>
              VOLTAR
            </Text>

          </Pressable>

        </View>

        <View style={styles.hero}>

          <Text style={styles.eyebrow}>
            ESTAMOS À SUA DISPOSIÇÃO
          </Text>

          <Text style={styles.title}>
            Entre em contato.
          </Text>

          <Text style={styles.description}>
            Fale conosco, esclareça suas dúvidas
            e conheça nosso estabelecimento.
          </Text>

        </View>

        {loading ? (

          <ActivityIndicator
            color={GOLD}
            size="large"
          />

        ) : error ? (

          <View style={styles.card}>

            <Text style={styles.description}>
              {error}
            </Text>

            <Pressable
              style={styles.outlineButton}
              onPress={refresh}
            >

              <Text style={styles.outlineText}>
                TENTAR NOVAMENTE
              </Text>

            </Pressable>

          </View>

        ) : (

          <View style={[

            styles.grid,

            wide && {
              flexDirection: 'row',
              flexWrap: 'wrap',
            },

          ]}>

            {contacts.map(contact => (

              <View

                key={contact.number}

                style={{
                  width: wide ? '48.5%' : '100%',
                }}

              >

                <ContactCard
                  {...contact}
                  onOpen={openLink}
                />

              </View>

            ))}

          </View>

        )}

        {!!linkError && (

          <Text style={{ color: '#F87171' }}>
            {linkError}
          </Text>

        )}

        <View style={styles.booking}>

          <Text style={styles.cardTitle}>
            Pronto para renovar seu estilo?
          </Text>

          <Text style={styles.description}>
            Conheça nossos serviços e escolha
            o melhor horário para você.
          </Text>

          <Pressable

            style={styles.goldButton}

            onPress={() =>
              router.push('/agendamento')
            }

          >

            <Text style={styles.goldButtonText}>
              AGENDAR HORÁRIO
            </Text>

          </Pressable>

        </View>

        <Text style={styles.footer}>

          {establishment.business_name}
          {' — '}
          Todos os direitos reservados.

        </Text>

      </View>

    </ScrollView>

  );

}

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: DARK,
  },

  container: {
    padding: 24,
    alignItems: 'center',
  },

  content: {
    width: '100%',
    maxWidth: 1100,
    gap: 28,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 15,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },

  logo: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '900',
  },

  back: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },

  hero: {
    paddingVertical: 40,
    gap: 16,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 12,
    letterSpacing: 3,
    fontWeight: '700',
  },

  title: {
    color: LIGHT,
    fontSize: 42,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 15,
    lineHeight: 24,
  },

  grid: {
    gap: 16,
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 12,
    padding: 25,
    gap: 16,
    flex: 1,
  },

  number: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
  },

  cardTitle: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '700',
  },

  outlineButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 7,
    padding: 15,
    alignItems: 'center',
  },

  outlineText: {
    color: GOLD,
    fontWeight: '700',
    fontSize: 12,
  },

  disabled: {
    opacity: 0.35,
  },

  booking: {
    backgroundColor: CARD,
    padding: 28,
    borderRadius: 12,
    gap: 18,
    borderWidth: 1,
    borderColor: GOLD,
  },

  goldButton: {
    backgroundColor: GOLD,
    padding: 17,
    borderRadius: 7,
    alignItems: 'center',
  },

  goldButtonText: {
    color: DARK,
    fontWeight: '800',
    fontSize: 13,
  },

  footer: {
    color: MUTED,
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 24,
  },

});