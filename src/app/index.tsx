import { router, useFocusEffect } from 'expo-router';
import type { ComponentRef } from 'react';
import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import OptimizedBackground from '@/components/optimized-background';
import ProfessionalCard from '@/components/professional-card';
import { useEstablishment } from '@/hooks/use-establishment';
import { getPublicProfessionals } from '@/services/team-api';
import type { PublicProfessional } from '@/types/professional';

const GOLD = "#C8A45D";
const DARK = "#0B0B0B";
const CARD = "#171717";
const LIGHT = "#F3EFE7";

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const { establishment } = useEstablishment();

  const isWide = width >= 850;
  const [positions, setPositions] = useState<Record<string, number>>({});

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const registerSection = (id: string) => (event: LayoutChangeEvent) => {
    const position = event.nativeEvent.layout.y;

    setPositions((current) => ({
      ...current,
      [id]: position,
    }));
  };

  const goTo = (id: string) => {
    scrollRef.current?.scrollTo({
      y: positions[id] ?? 0,
      animated: true,
    });
  };

  
  const [professionals, setProfessionals] =
    useState<PublicProfessional[]>([]);

  const [teamLoading, setTeamLoading] =
    useState(true);

  const [teamError, setTeamError] =
    useState(false);

  const [teamReload, setTeamReload] =
    useState(0);

  const lastTeamReload = useRef(0);

    useFocusEffect(
    useCallback(() => {

      let active = true;

      async function loadTeam() {

        setTeamLoading(true);
        setTeamError(false);

        try {

          const forceRefresh =
            teamReload !== lastTeamReload.current;

          lastTeamReload.current = teamReload;

          const data = await getPublicProfessionals({
            forceRefresh,
          });

          if (active) {
            setProfessionals(data.slice(0, 4));
          }

        } catch (error) {

          console.error(error);

          if (active) {
            setTeamError(true);
          }

        } finally {

          if (active) {
            setTeamLoading(false);
          }

        }
      }

      void loadTeam();

      return () => {
        active = false;
      };

    }, [teamReload])
  );


  
  const services = [
    {
      number: "01",
      title: "Barbearia",
      description:
        "Cortes, barba, acabamento e cuidados para valorizar seu estilo.",
      items: [
        "Corte masculino",
        "Barba",
        "Acabamento",
      ],
    },
    {
      number: "02",
      title: "Manicure & Pedicure",
      description:
        "Cuidados e serviços especializados para mãos e pés.",
      items: [
        "Manicure",
        "Pedicure",
        "Esmaltação",
      ],
    },
  ];


  return (
    <View style={styles.container}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        {/* CABEÇALHO */}
        <View style={[styles.header, isWide && styles.headerWide]}>
          <Pressable onPress={() => goTo("inicio")}>
            <Text style={styles.logo}>
              {establishment.business_name}
            </Text>
          </Pressable>

          <View style={styles.nav}>
            <Pressable onPress={() => goTo("inicio")}>
              <Text style={styles.navText}>Início</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/servicos')}>
              <Text style={styles.navText}>Serviços</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/equipe')}>
              <Text style={styles.navText}>Nossa equipe</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/contato')}>
              <Text style={styles.navText}>Contato</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/login')}>
              <Text style={styles.navText}>Entrar</Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.headerButton}
            onPress={() => router.push('/agendamento')}
          >
            <Text style={styles.headerButtonText}>AGENDAR HORÁRIO</Text>
          </Pressable>
        </View>

        {/* HERO */}
        <View style={styles.hero} onLayout={registerSection("inicio")}>
          
        <OptimizedBackground
          source={{
            uri: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1',
          }}
          style={styles.heroImage}
          priority="high"
          maxWidth={1800}
          quality={80}
          transition={0}
        >
            <View style={styles.heroOverlay} />

            <View style={styles.heroContent}>
              <Text style={styles.eyebrow}>ESTILO • CUIDADO • EXPERIÊNCIA</Text>

              <Text style={styles.heroTitle}>
                Mais que um corte.{" \n"}
                <Text style={styles.goldText}>Uma experiência.</Text>
              </Text>

              <Text style={styles.heroDescription}>
                Seu estilo merece atenção aos detalhes. Descubra um espaço
                pensado para você.
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.push('/servicos')}
              >
                <Text style={styles.primaryButtonText}>
                  CONHEÇA NOSSOS SERVIÇOS
                </Text>
              </Pressable>
            </View>

            <View style={styles.heroFooter}>
              <Text style={styles.heroFooterText}>
                SUA EXPERIÊNCIA COMEÇA AQUI
              </Text>
            </View>
          </OptimizedBackground>
        </View>

        {/* INTRODUÇÃO */}
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>BEM-VINDO AO {establishment.business_name.toUpperCase()}.</Text>
          <Text style={styles.introTitle}>Cuidado em cada detalhe.</Text>
          <Text style={styles.introDescription}>
            {establishment.description}
          </Text>
        </View>

        {/* SERVIÇOS */}
        <View style={styles.section} onLayout={registerSection("servicos")}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.eyebrow}>O QUE OFERECEMOS</Text>
              <Text style={styles.sectionTitle}>Nossos serviços</Text>
            </View>
            <Text style={styles.sectionNumber}>01 — {String(services.length).padStart(2, '0')}</Text>
          </View>

          <View style={styles.cards}>
            {services.map((service) => (
              <View
                key={service.number}
                style={[
                  styles.serviceCard,
                  {
                    width: width >= 600 ? '48%' : '100%',
                  },
                ]}
              >
                <Text style={styles.cardNumber}>{service.number}</Text>
                <View style={styles.cardLine} />
                <Text style={styles.cardTitle}>{service.title}</Text>
                <Text style={styles.cardDescription}>
                  {service.description}
                </Text>

                <View style={styles.itemList}>
                  {service.items.map((item) => (
                    <Text key={item} style={styles.serviceItem}>
                      — {item}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* EQUIPE */}
        <View style={styles.teamSection} onLayout={registerSection("equipe")}>
          <Text style={styles.eyebrow}>QUEM CUIDA DE VOCÊ</Text>
          <Text style={styles.sectionTitle}>Nossa equipe</Text>
          <Text style={styles.teamDescription}>
            Profissionais especializados em cada área, preparados para oferecer
            um atendimento de qualidade.
          </Text>

          {teamLoading ? (
            <View style={styles.teamMessage}>
              <ActivityIndicator color={GOLD} size="large" />
              <Text style={styles.teamText}>Carregando nossa equipe...</Text>
            </View>
          ) : teamError ? (
            <View style={styles.teamMessage}>
              <Text style={styles.teamText}>Não foi possível carregar nossa equipe.</Text>
              <Pressable onPress={() => setTeamReload((value) => value + 1)}>
                <Text style={styles.headerButtonText}>TENTAR NOVAMENTE</Text>
              </Pressable>
            </View>
          ) : professionals.length === 0 ? (
            <View style={styles.teamMessage}>
              <Text style={styles.teamText}>Nossa equipe está sendo atualizada.</Text>
            </View>
          ) : (
            <View style={styles.teamCards}>
              {professionals.map((professional) => (
                <View key={professional.id} style={{ width: width >= 600 ? '48%' : '100%' }}>
                  <ProfessionalCard professional={professional} compact />
                </View>
              ))}
            </View>
          )}

          <Pressable style={[styles.primaryButton, styles.teamButton]} onPress={() => router.push('/equipe')}>
            <Text style={styles.primaryButtonText}>CONHECER TODA A EQUIPE</Text>
          </Pressable>
        </View>

        {/* CONTATO / AGENDAMENTO */}
        <View
          style={styles.contactSection}
          onLayout={registerSection("contato")}
        >
          <Text style={styles.eyebrow}>SEU MOMENTO</Text>
          <Text style={styles.contactTitle}>
            Pronto para sua próxima experiência?
          </Text>
          <Text style={styles.contactDescription}>
            Escolha seu serviço, profissional e horário. Realize seu agendamento
            diretamente pelo site, de forma rápida e prática.
          </Text>

          <Pressable
            style={styles.contactButton}
            onPress={() => router.push('/agendamento')}
          >
            <Text style={styles.contactButtonText}>
              AGENDAR MEU HORÁRIO
            </Text>
          </Pressable>
        </View>

        {/* RODAPÉ */}
        <View style={styles.footer}>
          <Text style={styles.logo}>
            {establishment.business_name}<Text style={styles.logoDot}>.</Text>
          </Text>
          <Text style={styles.footerText}>
            Cuidado, qualidade e estilo em um só lugar.
          </Text>

          <Pressable
            accessibilityRole="link"
            style={styles.privacyButton}
            onPress={() => router.push('./privacidade')}
          >
            <Text style={styles.privacyLink}>
              Política de privacidade
            </Text>
          </Pressable>

          <View style={styles.footerLine} />
          <Text style={styles.copyright}>
            © {new Date().getFullYear()} {establishment.business_name}. Todos os direitos reservados.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  header: {
    minHeight: 82,
    paddingHorizontal: 24,
    paddingVertical: 18,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
    backgroundColor: DARK,
    zIndex: 2,
  },
  headerWide: {
    paddingHorizontal: "7%",
  },
  logo: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 3,
  },
  logoDot: {
    color: GOLD,
  },
  nav: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 24,
    alignItems: "center",
  },
  navText: {
    color: "#D0CCC4",
    fontSize: 13,
  },
  headerButton: {
    borderWidth: 1,
    borderColor: GOLD,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  headerButtonText: {
    color: GOLD,
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  hero: {
    minHeight: 570,
    backgroundColor: "#202020",
  },
  heroImage: {
    minHeight: 570,
    justifyContent: "center",
    paddingHorizontal: "8%",
    paddingVertical: 90,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  heroContent: {
    maxWidth: 680,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 3,
    marginBottom: 18,
  },
  heroTitle: {
    color: LIGHT,
    fontSize: 52,
    lineHeight: 62,
    fontWeight: "800",
    letterSpacing: -1,
  },
  goldText: {
    color: GOLD,
  },
  heroDescription: {
    color: "#DDD8CE",
    fontSize: 16,
    lineHeight: 27,
    maxWidth: 460,
    marginTop: 22,
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: GOLD,
    paddingHorizontal: 24,
    paddingVertical: 17,
    alignSelf: "flex-start",
  },
  primaryButtonText: {
    color: DARK,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  heroFooter: {
    position: "absolute",
    bottom: 24,
    left: "8%",
    right: "8%",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heroFooterText: {
    color: "#D8D2C7",
    fontSize: 9,
    letterSpacing: 2,
  },

  intro: {
    paddingHorizontal: 24,
    paddingVertical: 90,
    alignItems: "center",
    backgroundColor: "#111111",
  },
  introTitle: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 18,
  },
  introDescription: {
    color: "#AAA49A",
    maxWidth: 620,
    textAlign: "center",
    fontSize: 15,
    lineHeight: 27,
  },

  section: {
    paddingHorizontal: "7%",
    paddingVertical: 85,
    backgroundColor: DARK,
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 35,
    flexWrap: "wrap",
    gap: 15,
  },
  sectionTitle: {
    color: LIGHT,
    fontSize: 36,
    fontWeight: "700",
  },
  sectionNumber: {
    color: "#77716A",
    fontSize: 12,
    letterSpacing: 2,
  },
  cards: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 18,
  },
  serviceCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 27,
    minHeight: 290,
  },
  cardNumber: {
    color: GOLD,
    fontSize: 13,
    letterSpacing: 2,
  },
  cardLine: {
    height: 1,
    width: 42,
    backgroundColor: GOLD,
    marginTop: 22,
    marginBottom: 24,
  },
  cardTitle: {
    color: LIGHT,
    fontSize: 23,
    fontWeight: "700",
    marginBottom: 12,
  },
  cardDescription: {
    color: "#AAA49A",
    fontSize: 13,
    lineHeight: 22,
  },
  itemList: {
    marginTop: 22,
    gap: 9,
  },
  serviceItem: {
    color: "#D3CFC7",
    fontSize: 12,
  },

  teamSection: {
    paddingHorizontal: "7%",
    paddingVertical: 85,
    backgroundColor: "#151515",
  },
  teamDescription: {
    color: "#AAA49A",
    fontSize: 14,
    lineHeight: 24,
    maxWidth: 520,
    marginTop: 12,
    marginBottom: 32,
  },
  teamCards: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 16,
  },
  teamMessage: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#292929",
    padding: 24,
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  teamText: {
    color: "#AAA49A",
    fontSize: 13,
    lineHeight: 22,
    textAlign: "center",
  },
  teamButton: {
    marginTop: 28,
    alignSelf: "center",
  },

  contactSection: {
    paddingHorizontal: 24,
    paddingVertical: 100,
    alignItems: "center",
    backgroundColor: "#211D16",
  },
  contactTitle: {
    color: LIGHT,
    fontSize: 36,
    fontWeight: "700",
    textAlign: "center",
    maxWidth: 650,
  },
  contactDescription: {
    color: "#C4BDB0",
    textAlign: "center",
    maxWidth: 560,
    fontSize: 14,
    lineHeight: 25,
    marginTop: 18,
    marginBottom: 28,
  },
  contactButton: {
    borderWidth: 1,
    borderColor: GOLD,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  contactButtonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  footer: {
    backgroundColor: "#080808",
    paddingHorizontal: 24,
    paddingVertical: 42,
    alignItems: "center",
  },
  footerText: {
    color: "#99938A",
    fontSize: 12,
    marginTop: 12,
  },
  footerLine: {
    height: 1,
    backgroundColor: "#292929",
    width: "100%",
    maxWidth: 900,
    marginVertical: 28,
  },
  copyright: {
    color: "#77716A",
    fontSize: 10,
    textAlign: "center",
  },

  privacyButton: {
  minHeight: 48,
  marginTop: 12,
  justifyContent: 'center',
  alignItems: 'center',
},

privacyLink: {
  color: GOLD,
  fontSize: 13,
  fontWeight: '600',
  textDecorationLine: 'underline',
},
});