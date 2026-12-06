
import ServiceCategoryPage from '../../components/service-category-page';

export default function BarbeariaScreen() {
  return (
    <ServiceCategoryPage
      title="Barbearia"
      eyebrow="ESTILO E PERSONALIDADE"
      description="Cuidado, técnica e atenção aos detalhes para valorizar seu estilo."
      image="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1400"
      services={[
        { name: 'Corte masculino', description: 'Cortes tradicionais e modernos.' },
        { name: 'Barba', description: 'Cuidados e acabamento para sua barba.' },
        { name: 'Corte + Barba', description: 'Uma experiência completa de cuidado.' },
        { name: 'Acabamento', description: 'Detalhes e finalização do visual.' },
      ]}
    />
  );
}
