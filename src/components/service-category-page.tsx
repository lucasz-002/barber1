import { Link } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import OptimizedBackground from '@/components/optimized-background';
type ServiceItem = {
  name: string;
  description: string;
};

type Props = {
  title: string;
  eyebrow: string;
  description: string;
  image: string;
  services: ServiceItem[];
};

export default function ServiceCategoryPage({
  title,
  eyebrow,
  description,
  image,
  services,
}: Props) {
  const { width } = useWindowDimensions();
  const wide = width >= 750;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Link href="/servicos" asChild>
          <Pressable>
            <Text style={styles.logo}>BARBER<Text style={styles.gold}>.</Text></Text>
          </Pressable>
        </Link>

        <Link href="/servicos" asChild>
          <Pressable>
            <Text style={styles.back}>← TODAS AS CATEGORIAS</Text>
          </Pressable>
        </Link>
      </View>

      <OptimizedBackground
        source={{ uri: image }}
        style={styles.hero}
        priority="high"
        maxWidth={1800}
        quality={80}
        transition={0}
      >
        <View style={styles.overlay} />
        <View style={styles.heroContent}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
      </OptimizedBackground>

      <View style={styles.content}>
        <Text style={styles.sectionEyebrow}>CONHEÇA NOSSAS OPÇÕES</Text>
        <Text style={styles.sectionTitle}>
          {title === 'Bebidas' ? 'Produtos disponíveis' : 'Nossos serviços'}
        </Text>

        <View style={[styles.list, wide && styles.listWide]}>
          {services.map((service, index) => (
            <View key={service.name} style={styles.item}>
              <Text style={styles.itemNumber}>
                {String(index + 1).padStart(2, '0')}
              </Text>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>{service.name}</Text>
                <Text style={styles.itemDescription}>{service.description}</Text>
              </View>
              <Text style={styles.itemArrow}>→</Text>
            </View>
          ))}
        </View>

        <Link href="/" asChild>
          <Pressable style={styles.homeButton}>
            <Text style={styles.homeButtonText}>VOLTAR AO INÍCIO</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.footer}>
        <Text style={styles.logo}>BARBER<Text style={styles.gold}>.</Text></Text>
        <Text style={styles.footerText}>Cuidado, qualidade e estilo em um só lugar.</Text>
      </View>
    </ScrollView>
  );
}

const GOLD = '#C8A45D';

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
  back: { color: GOLD, fontSize: 11, fontWeight: 'bold', letterSpacing: 1 },
  hero: { minHeight: 330, justifyContent: 'center', paddingHorizontal: '8%', paddingVertical: 65 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.65)' },
  heroContent: { maxWidth: 650 },
  eyebrow: { color: GOLD, fontSize: 11, fontWeight: 'bold', letterSpacing: 3, marginBottom: 15 },
  title: { color: '#F3EFE7', fontSize: 48, fontWeight: '800' },
  description: { color: '#DDD8CE', fontSize: 15, lineHeight: 25, marginTop: 15 },
  content: { paddingHorizontal: '7%', paddingVertical: 65 },
  sectionEyebrow: { color: GOLD, fontSize: 10, letterSpacing: 2, fontWeight: 'bold' },
  sectionTitle: { color: '#F3EFE7', fontSize: 32, fontWeight: '700', marginTop: 12, marginBottom: 30 },
  list: { gap: 12 },
  listWide: { flexDirection: 'row', flexWrap: 'wrap' },
  item: {
    width: '100%',
    minHeight: 105,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#292929',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  itemNumber: { color: GOLD, fontSize: 13 },
  itemInfo: { flex: 1 },
  itemTitle: { color: '#F3EFE7', fontSize: 17, fontWeight: '700' },
  itemDescription: { color: '#AAA49A', fontSize: 12, marginTop: 7, lineHeight: 19 },
  itemArrow: { color: GOLD, fontSize: 20 },
  homeButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: GOLD,
    paddingHorizontal: 22,
    paddingVertical: 15,
    marginTop: 35,
  },
  homeButtonText: { color: GOLD, fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
  footer: { backgroundColor: '#080808', padding: 35, alignItems: 'center' },
  footerText: { color: '#888078', fontSize: 12, marginTop: 12 },
});