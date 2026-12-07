
import { Link } from 'expo-router';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

const GOLD = '#C8A45D';

const categories = [
  {
    title: 'Barbearia',
    subtitle: 'Estilo e personalidade em cada detalhe.',
    description: 'Cortes, barba e cuidados masculinos.',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1000',
    href: '/servicos/barbearia' as const,
    number: '01',
  },
  {
    title: 'Manicure & Pedicure',
    subtitle: 'Cuidado e atenção para você.',
    description: 'Serviços especializados para mãos e pés.',
    image: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1000',
    href: '/servicos/manicure' as const,
    number: '02',
  },
  {
    title: 'Bebidas',
    subtitle: 'Uma pausa para aproveitar.',
    description: 'Conheça as opções disponíveis no estabelecimento.',
    image: 'https://images.unsplash.com/photo-1532634896-26909d0d4b8d?w=1000',
    href: '/servicos/bebidas' as const,
    number: '03',
  },
];

export default function ServicesScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 850;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Link href="/" asChild>
          <Pressable>
            <Text style={styles.logo}>BARBER<Text style={styles.gold}>.</Text></Text>
          </Pressable>
        </Link>

        <Link href="/" asChild>
          <Pressable>
            <Text style={styles.back}>← VOLTAR AO INÍCIO</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.intro}>
        <Text style={styles.eyebrow}>EXPERIÊNCIA BARBER.</Text>
        <Text style={styles.title}>Nossos serviços</Text>
        <Text style={styles.description}>
          Explore nossas categorias e encontre o serviço ideal para você.
          Cada detalhe foi pensado para proporcionar uma ótima experiência.
        </Text>
      </View>

      <View style={[styles.cards, wide && styles.cardsWide]}>
        {categories.map((category) => (
          <Link key={category.number} href={category.href} asChild>
            <Pressable
              style={StyleSheet.flatten([
                styles.card,
              wide && styles.cardWide,
            ])}>
              <ImageBackground
                source={{ uri: category.image }}
                style={styles.image}
                imageStyle={styles.imageRadius}
              >
                <View style={styles.overlay} />
                <View style={styles.cardContent}>
                  <Text style={styles.number}>{category.number}</Text>
                  <View>
                    <Text style={styles.cardTitle}>{category.title}</Text>
                    <Text style={styles.subtitle}>{category.subtitle}</Text>
                  </View>
                </View>
              </ImageBackground>

              <View style={styles.cardFooter}>
                <Text style={styles.cardDescription}>{category.description}</Text>
                <Text style={styles.explore}>EXPLORAR →</Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.logo}>BARBER<Text style={styles.gold}>.</Text></Text>
        <Text style={styles.footerText}>Cuidado, qualidade e estilo em um só lugar.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  header: {
    minHeight: 82,
    paddingHorizontal: '7%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#242424',
  },
  logo: { color: '#F3EFE7', fontSize: 24, fontWeight: '900', letterSpacing: 3 },
  gold: { color: GOLD },
  back: { color: GOLD, fontSize: 11, letterSpacing: 1, fontWeight: 'bold' },
  intro: { paddingHorizontal: 24, paddingTop: 75, paddingBottom: 45, alignItems: 'center' },
  eyebrow: { color: GOLD, fontSize: 11, letterSpacing: 3, fontWeight: 'bold', marginBottom: 15 },
  title: { color: '#F3EFE7', fontSize: 42, fontWeight: '800', textAlign: 'center' },
  description: {
    color: '#AAA49A',
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 570,
    marginTop: 16,
  },
  cards: { paddingHorizontal: '7%', paddingBottom: 80, gap: 24 },
  cardsWide: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { width: '100%', backgroundColor: '#171717', borderWidth: 1, borderColor: '#292929' },
  cardWide: { width: '31.5%' },
  image: { height: 270, justifyContent: 'space-between', padding: 22 },
  imageRadius: { resizeMode: 'cover' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  cardContent: { flex: 1, justifyContent: 'space-between', zIndex: 1 },
  number: { color: GOLD, fontSize: 13, letterSpacing: 2 },
  cardTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '800' },
  subtitle: { color: '#E1DCD2', fontSize: 13, marginTop: 8 },
  cardFooter: { padding: 22, gap: 18 },
  cardDescription: { color: '#AAA49A', fontSize: 13, lineHeight: 21 },
  explore: { color: GOLD, fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },
  footer: { padding: 35, alignItems: 'center', backgroundColor: '#080808' },
  footerText: { color: '#888078', fontSize: 12, marginTop: 12 },
});