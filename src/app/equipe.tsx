
import React from 'react';
import {
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';

const GOLD = '#C8A45D';
const BACKGROUND = '#0B0B0B';
const CARD = '#171717';

const professionals = [
  {
    id: '1',
    name: 'Profissional 01',
    role: 'Barbeiro',
    specialty: 'Cortes masculinos e barba',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800',
    category: 'barbeiro',
  },
  {
    id: '2',
    name: 'Profissional 02',
    role: 'Barbeiro',
    specialty: 'Cortes e acabamento',
    image:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800',
    category: 'barbeiro',
  },
  {
    id: '3',
    name: 'Profissional 03',
    role: 'Manicure',
    specialty: 'Manicure e esmaltação',
    image:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=800',
    category: 'manicure',
  },
  {
    id: '4',
    name: 'Profissional 04',
    role: 'Manicure',
    specialty: 'Manicure e pedicure',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800',
    category: 'manicure',
  },
];

export default function EquipeScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 850;

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/servicos')}>
          <Text style={styles.headerLink}>SERVIÇOS</Text>
        </Pressable>
      </View>

      <ImageBackground
        source={{
          uri: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1600',
        }}
        style={styles.hero}
        imageStyle={{ opacity: 0.35 }}
      >
        <View style={styles.heroContent}>
          <Text style={styles.eyebrow}>QUEM FAZ ACONTECER</Text>
          <Text style={styles.heroTitle}>Nossa Equipe</Text>
          <Text style={styles.heroDescription}>
            Conheça os profissionais responsáveis por transformar
            cada atendimento em uma experiência especial.
          </Text>
        </View>
      </ImageBackground>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Profissionais</Text>
        <Text style={styles.sectionDescription}>
          Conheça nossos especialistas e suas áreas de atuação.
        </Text>

        <View style={styles.grid}>
          {professionals.map((professional) => (
            <View
              key={professional.id}
              style={[
                styles.card,
                { width: isWide ? '47%' : '100%' },
              ]}
            >
              <ImageBackground
                source={{ uri: professional.image }}
                style={styles.professionalImage}
                imageStyle={styles.imageRadius}
              />

              <View style={styles.cardContent}>
                <Text style={styles.professionalRole}>
                  {professional.role.toUpperCase()}
                </Text>

                <Text style={styles.professionalName}>
                  {professional.name}
                </Text>

                <Text style={styles.specialty}>
                  {professional.specialty}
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
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
          <Text style={styles.footerText}>
            Excelência em cada detalhe.
          </Text>
          <Pressable onPress={() => router.push('/')}>
            <Text style={styles.backLink}>VOLTAR AO INÍCIO</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  header: {
    minHeight: 76,
    paddingHorizontal: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },
  gold: {
    color: GOLD,
  },
  headerLink: {
    color: GOLD,
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '700',
  },
  hero: {
    minHeight: 330,
    justifyContent: 'center',
    backgroundColor: '#222222',
  },
  heroContent: {
    paddingHorizontal: 35,
    maxWidth: 750,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 12,
    letterSpacing: 4,
    marginBottom: 15,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 15,
  },
  heroDescription: {
    color: '#D0D0D0',
    fontSize: 16,
    lineHeight: 26,
    maxWidth: 550,
  },
  content: {
    padding: 35,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },
  sectionDescription: {
    color: '#999999',
    fontSize: 15,
    marginTop: 10,
    marginBottom: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 25,
  },
  card: {
    backgroundColor: CARD,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#292929',
  },
  professionalImage: {
    height: 280,
    backgroundColor: '#292929',
  },
  imageRadius: {
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 22,
  },
  professionalRole: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 3,
  },
  professionalName: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '700',
    marginTop: 9,
  },
  specialty: {
    color: '#AAAAAA',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 20,
  },
  button: {
    borderWidth: 1,
    borderColor: GOLD,
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 4,
  },
  buttonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 65,
    marginTop: 45,
    borderTopWidth: 1,
    borderTopColor: '#292929',
  },
  footerText: {
    color: '#888888',
    marginTop: 12,
  },
  backLink: {
    color: GOLD,
    fontSize: 11,
    marginTop: 25,
    letterSpacing: 2,
  },
});