
import { router } from 'expo-router';
import {
  ImageBackground,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';

const contact = {
  address: '',
  whatsapp: '',
  instagram: '',
  phone: '',
  hours: '',
};

export default function ContatoScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 850;

  const whatsappUrl = contact.whatsapp
    ? `https://wa.me/${contact.whatsapp}`
    : '';

  const mapsUrl = contact.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`
    : '';

  const openLink = async (url: string) => {
    if (url) {
      await Linking.openURL(url);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* CABEÇALHO */}
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.navText}>VOLTAR AO INÍCIO</Text>
        </Pressable>
      </View>

      {/* HERO */}
      <ImageBackground
        source={{
          uri: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600',
        }}
        style={styles.hero}
      >
        <View style={styles.overlay} />

        <View style={styles.heroContent}>
          <Text style={styles.eyebrow}>
            ESTAMOS À SUA DISPOSIÇÃO
          </Text>

          <Text style={styles.heroTitle}>
            Entre em contato.
          </Text>

          <Text style={styles.heroDescription}>
            Tire suas dúvidas, conheça nosso espaço
            e descubra uma nova experiência de cuidado.
          </Text>
        </View>
      </ImageBackground>

      {/* INFORMAÇÕES */}
      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          FALE CONOSCO
        </Text>

        <Text style={styles.sectionTitle}>
          Será um prazer receber você.
        </Text>

        <View
          style={[
            styles.grid,
            { flexDirection: isWide ? 'row' : 'column' },
          ]}
        >
          {/* LOCALIZAÇÃO */}
          <View style={styles.card}>
            <Text style={styles.number}>01</Text>

            <Text style={styles.cardTitle}>
              Localização
            </Text>

            <Text style={styles.cardDescription}>
              {contact.address || 'Endereço em breve.'}
            </Text>

            <Pressable
              disabled={!mapsUrl}
              onPress={() => openLink(mapsUrl)}
              style={[
                styles.outlineButton,
                !mapsUrl && styles.disabled,
              ]}
            >
              <Text style={styles.outlineButtonText}>
                COMO CHEGAR
              </Text>
            </Pressable>
          </View>

          {/* HORÁRIOS */}
          <View style={styles.card}>
            <Text style={styles.number}>02</Text>

            <Text style={styles.cardTitle}>
              Funcionamento
            </Text>

            <Text style={styles.cardDescription}>
              {contact.hours ||
                'Horários de funcionamento em breve.'}
            </Text>
          </View>

          {/* CONTATO */}
          <View style={styles.card}>
            <Text style={styles.number}>03</Text>

            <Text style={styles.cardTitle}>
              Atendimento
            </Text>

            <Text style={styles.cardDescription}>
              {contact.phone ||
                'Telefone em breve.'}
            </Text>

            <Pressable
              disabled={!whatsappUrl}
              onPress={() => openLink(whatsappUrl)}
              style={[
                styles.outlineButton,
                !whatsappUrl && styles.disabled,
              ]}
            >
              <Text style={styles.outlineButtonText}>
                WHATSAPP
              </Text>
            </Pressable>

            <Pressable
              disabled={!contact.instagram}
              onPress={() => openLink(contact.instagram)}
              style={[
                styles.outlineButton,
                !contact.instagram && styles.disabled,
              ]}
            >
              <Text style={styles.outlineButtonText}>
                INSTAGRAM
              </Text>
            </Pressable>
          </View>
        </View>

        {/* CHAMADA FINAL */}
        <View style={styles.cta}>
          <Text style={styles.eyebrow}>
            SUA EXPERIÊNCIA COMEÇA AQUI
          </Text>

          <Text style={styles.ctaTitle}>
            Estilo, cuidado e personalidade.
          </Text>

          <Text style={styles.ctaDescription}>
            Conheça nossos serviços e encontre
            o atendimento ideal para você.
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => router.push('/servicos')}
          >
            <Text style={styles.buttonText}>
              CONHECER SERVIÇOS
            </Text>
          </Pressable>
        </View>

        {/* RODAPÉ */}
        <View style={styles.footer}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>

          <Text style={styles.footerText}>
            Excelência em cada detalhe.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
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
  navText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  hero: {
    minHeight: 380,
    justifyContent: 'center',
    backgroundColor: CARD,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  heroContent: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 30,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 15,
  },
  heroTitle: {
    color: LIGHT,
    fontSize: 46,
    fontWeight: '900',
    marginBottom: 20,
  },
  heroDescription: {
    color: '#CCCCCC',
    fontSize: 16,
    lineHeight: 26,
    maxWidth: 550,
  },
  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 25,
    paddingTop: 65,
  },
  sectionTitle: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 35,
  },
  grid: {
    gap: 20,
  },
  card: {
    flex: 1,
    backgroundColor: CARD,
    padding: 28,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    minHeight: 250,
  },
  number: {
    color: GOLD,
    fontSize: 35,
    fontWeight: '300',
    marginBottom: 20,
  },
  cardTitle: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 15,
  },
  cardDescription: {
    color: '#AAAAAA',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 20,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: GOLD,
    padding: 14,
    alignItems: 'center',
    marginTop: 10,
    borderRadius: 4,
  },
  outlineButtonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  disabled: {
    opacity: 0.4,
  },
  cta: {
    alignItems: 'center',
    paddingVertical: 85,
    paddingHorizontal: 15,
  },
  ctaTitle: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
  ctaDescription: {
    color: '#AAAAAA',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    marginTop: 15,
    maxWidth: 500,
  },
  button: {
    backgroundColor: GOLD,
    paddingVertical: 17,
    paddingHorizontal: 25,
    borderRadius: 4,
    marginTop: 25,
  },
  buttonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  footer: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#292929',
    paddingVertical: 40,
  },
  footerText: {
    color: '#888888',
    marginTop: 12,
  },
});