import { router } from 'expo-router';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useEstablishment } from '@/hooks/use-establishment';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

type PrivacySection = {
  title: string;
  paragraphs: string[];
};

export default function PrivacidadeScreen() {
  const { establishment } = useEstablishment();

  const businessName = establishment.business_name;

  const sections: PrivacySection[] = [
    {
      title: '1. Sobre esta política',
      paragraphs: [
        `Esta Política de Privacidade descreve como os dados pessoais são tratados durante a utilização da plataforma de serviços e agendamentos do estabelecimento ${businessName}.`,
        'O tratamento de dados pessoais deve observar a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).',
      ],
    },
    {
      title: '2. Dados pessoais coletados',
      paragraphs: [
        'Durante o cadastro e a utilização da plataforma, poderão ser tratados os seguintes dados:',
        '• Nome completo;\n• Endereço de e-mail;\n• Número de telefone;\n• Informações de autenticação;\n• Histórico de agendamentos;\n• Serviços contratados;\n• Registros de pagamentos;\n• Informações técnicas necessárias ao funcionamento e à segurança da plataforma.',
      ],
    },
    {
      title: '3. Finalidade do tratamento',
      paragraphs: [
        'Os dados pessoais são utilizados para:',
        '• Criar e gerenciar contas de usuários;\n• Realizar e administrar agendamentos;\n• Identificar clientes e profissionais;\n• Organizar horários e atendimentos;\n• Registrar pagamentos por serviços;\n• Enviar comunicações relacionadas à conta e aos atendimentos;\n• Garantir o funcionamento e a segurança do sistema;\n• Cumprir obrigações legais aplicáveis.',
      ],
    },
    {
      title: '4. Bases legais',
      paragraphs: [
        'Conforme a finalidade do tratamento, poderão ser utilizadas as bases legais previstas na LGPD, incluindo a execução de contrato ou de procedimentos preliminares, o cumprimento de obrigações legais e o legítimo interesse, quando aplicável.',
        'Quando o consentimento for necessário, deverá ser solicitado de maneira específica, informada e adequada à finalidade.',
      ],
    },
    {
      title: '5. Armazenamento e segurança',
      paragraphs: [
        'A plataforma utiliza serviços de infraestrutura tecnológica para hospedagem, armazenamento de dados e autenticação.',
        'São utilizados mecanismos de autenticação e controle de acesso destinados a restringir a consulta de informações conforme as permissões de cada usuário.',
        'As senhas são gerenciadas pelo serviço de autenticação. O estabelecimento não possui acesso direto às senhas dos usuários.',
        'Embora sejam adotadas medidas de segurança, nenhum sistema pode garantir proteção absoluta contra todos os riscos.',
      ],
    },
    {
      title: '6. Compartilhamento de dados',
      paragraphs: [
        'Os dados poderão ser disponibilizados aos profissionais e administradores autorizados, conforme a necessidade de execução dos serviços.',
        'Também poderão ser tratados por fornecedores de infraestrutura, autenticação, hospedagem, suporte técnico e envio de comunicações.',
        'O tratamento por fornecedores poderá envolver infraestrutura localizada fora do Brasil, observados os requisitos legais aplicáveis às transferências internacionais de dados.',
        'Informações também poderão ser fornecidas quando houver obrigação legal ou determinação de autoridade competente.',
      ],
    },
    {
      title: '7. Pagamentos',
      paragraphs: [
        'A plataforma permite o registro administrativo de pagamentos relacionados aos serviços prestados.',
        'O sistema não realiza diretamente o processamento de cartões de crédito ou débito e não solicita o número completo do cartão ou seu código de segurança.',
      ],
    },
    {
      title: '8. Prazo de armazenamento',
      paragraphs: [
        'Os dados pessoais poderão ser mantidos durante o período necessário para a prestação dos serviços, manutenção da conta, cumprimento de obrigações legais e exercício regular de direitos.',
        'Solicitações de exclusão serão avaliadas considerando as finalidades do tratamento e as hipóteses legais de conservação dos dados.',
      ],
    },
    {
      title: '9. Direitos dos titulares',
      paragraphs: [
        'Nos termos da LGPD, o titular poderá solicitar, conforme aplicável:',
        '• Confirmação da existência de tratamento;\n• Acesso aos dados pessoais;\n• Correção de informações incompletas ou incorretas;\n• Anonimização, bloqueio ou eliminação de dados tratados irregularmente;\n• Portabilidade, observada a regulamentação aplicável;\n• Informações sobre compartilhamento;\n• Revogação do consentimento, quando aplicável;\n• Oposição ao tratamento nas hipóteses previstas em lei.',
      ],
    },
    {
      title: '10. Armazenamento local e sessão',
      paragraphs: [
        'A plataforma utiliza mecanismos de armazenamento local para manter a sessão de autenticação e informações técnicas necessárias ao seu funcionamento.',
        'Ao utilizar dispositivos compartilhados, recomenda-se encerrar a sessão após finalizar o acesso.',
      ],
    },
    {
      title: '11. Responsabilidade pelo tratamento',
      paragraphs: [
        `O estabelecimento ${businessName} é responsável pelas decisões relacionadas ao tratamento dos dados pessoais de seus clientes no contexto dos serviços prestados.`,
        'Os fornecedores de tecnologia poderão atuar no tratamento de dados conforme suas respectivas responsabilidades e as condições contratadas.',
      ],
    },
    {
      title: '12. Alterações nesta política',
      paragraphs: [
        'Esta política poderá ser atualizada em razão de alterações legais, operacionais ou tecnológicas.',
        'A versão atualizada será disponibilizada nesta página.',
      ],
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/')}
        >
          <Text style={styles.logo}>
            {businessName}
            <Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          style={styles.backButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
        >
          <Text style={styles.link}>VOLTAR</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          TRANSPARÊNCIA E SEGURANÇA
        </Text>

        <Text
          accessibilityRole="header"
          style={styles.title}
        >
          Política de privacidade
        </Text>

        <Text style={styles.description}>
          Conheça as informações sobre o tratamento
          dos seus dados pessoais em nossa plataforma.
        </Text>

        <Text style={styles.version}>
          Versão 1.0 — Dezembro de 2026
        </Text>

        <View style={styles.divider} />

        {sections.map((section) => (
          <View
            key={section.title}
            style={styles.section}
          >
            <Text
              accessibilityRole="header"
              style={styles.sectionTitle}
            >
              {section.title}
            </Text>

            {section.paragraphs.map((paragraph, index) => (
              <Text
                key={index}
                style={styles.paragraph}
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text
            accessibilityRole="header"
            style={styles.sectionTitle}
          >
            13. Contato e solicitações
          </Text>

          <Text style={styles.paragraph}>
            Para esclarecer dúvidas sobre privacidade
            ou exercer seus direitos relacionados aos
            dados pessoais, entre em contato com o
            estabelecimento pelos canais disponibilizados
            na página de contato.
          </Text>

          <Pressable
            accessibilityRole="link"
            style={styles.contactButton}
            onPress={() => router.push('/contato')}
          >
            <Text style={styles.contactButtonText}>
              ENTRAR EM CONTATO
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          © {new Date().getFullYear()} {businessName}.
          {' '}Todos os direitos reservados.
        </Text>
      </View>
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
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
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

  backButton: {
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },

  link: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },

  content: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
    flex: 1,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 16,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 16,
  },

  description: {
    color: MUTED,
    fontSize: 15,
    lineHeight: 25,
    marginBottom: 16,
  },

  version: {
    color: MUTED,
    fontSize: 12,
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 32,
  },

  section: {
    marginBottom: 32,
    gap: 12,
  },

  sectionTitle: {
    color: GOLD,
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 27,
  },

  paragraph: {
    color: '#D0CCC4',
    fontSize: 14,
    lineHeight: 25,
  },

  contactCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 24,
    gap: 16,
  },

  contactButton: {
    backgroundColor: GOLD,
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
  },

  contactButtonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
  },

  footer: {
    padding: 25,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#292929',
  },

  footerText: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
  },
});