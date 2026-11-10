import React from 'react';

export type FaqCategory =
  | 'all'
  | 'compras'
  | 'entrega'
  | 'criadores'
  | 'seguranca'
  | 'suporte';

export interface FaqItem {
  id: string;
  category: FaqCategory;
  categoryLabel: string;
  question: string;
  answer: React.ReactNode;
  tags: string[];
  popular?: boolean;
}

export interface FaqCategoryOption {
  id: FaqCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

