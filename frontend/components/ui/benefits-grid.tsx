import { Shield, Cpu, Zap } from 'lucide-react';

interface BenefitProps {
  icon: React.ComponentType<any>;
  label: string;
  description: string;
}

const Benefit = ({ icon: Icon, label, description }: BenefitProps) => (
  <div className="text-center">
    <Icon className="w-12 h-12 text-sub mx-auto mb-4" strokeWidth={1.5} />
    <h3 className="text-base font-semibold text-text mb-2">{label}</h3>
    <p className="text-sm text-sub leading-6">{description}</p>
  </div>
);

export const BenefitsGrid = () => (
  <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
    <Benefit 
      icon={Shield} 
      label="Полная приватность" 
      description="Мы не храним логи, ключи, память, код, переписки. Всё только у вас." 
    />
    <Benefit 
      icon={Cpu} 
      label="Каскадная обработка" 
      description="3 модели работают последовательно для максимального качества ответа." 
    />
    <Benefit 
      icon={Zap} 
      label="Open Source" 
      description="Полностью открытый код на GitHub." 
    />
  </div>
);
