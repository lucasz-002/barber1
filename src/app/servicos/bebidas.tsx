
import ServiceCategoryPage from '@/components/service-category-page';

export default function BebidasScreen() {
  return (
    <ServiceCategoryPage
      title="Bebidas"
      eyebrow="UMA PAUSA PARA APROVEITAR"
      description="Conheça as bebidas disponíveis em nosso estabelecimento."
      image="https://images.unsplash.com/photo-1532634896-26909d0d4b8d?w=1400"
      services={[
        { name: 'Energéticos', description: 'Consulte as opções disponíveis.' },
        { name: 'Refrigerantes', description: 'Consulte as opções disponíveis.' },
        { name: 'Água', description: 'Consulte as opções disponíveis.' },
      ]}
    />
  );
}