
import ServiceCategoryPage from '@/components/service-category-page';

export default function ManicureScreen() {
  return (
    <ServiceCategoryPage
      title="Manicure & Pedicure"
      eyebrow="CUIDADO EM CADA DETALHE"
      description="Um espaço dedicado ao cuidado das mãos e dos pés, com atenção e qualidade."
      image="https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1400"
      services={[
        { name: 'Manicure', description: 'Cuidados e tratamento das unhas das mãos.' },
        { name: 'Pedicure', description: 'Cuidados e tratamento das unhas dos pés.' },
        { name: 'Esmaltação', description: 'Finalização com esmaltação.' },
      ]}
    />
  );
}