'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { openJivoChat } from '@/lib/jivo';
import {
  FaqCategory,
  FAQ_ITEMS,
  FaqHeader,
  FaqQuickCards,
  FaqCategoryTabs,
  FaqAccordionList,
  FaqCtaBanner,
} from '@/components/faq';

export default function FaqPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('all');
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({
    'compras-1': true,
    'entrega-1': true,
  });
  const [feedback, setFeedback] = useState<Record<string, 'yes' | 'no'>>({});
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleFeedback = (id: string, type: 'yes' | 'no') => {
    setFeedback((prev) => ({ ...prev, [id]: type }));
    setFeedbackToast('Obrigado pelo seu feedback! Isso nos ajuda a melhorar.');
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  // Filtro inteligente por pesquisa e categoria
  const filteredFaqs = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();

    return FAQ_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;

      if (!matchesCategory) return false;
      if (!term) return true;

      const inQuestion = item.question.toLowerCase().includes(term);
      const inCategory = item.categoryLabel.toLowerCase().includes(term);
      const inTags = item.tags.some((t) => t.toLowerCase().includes(term));

      return inQuestion || inCategory || inTags;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#08090d] text-white flex flex-col font-sans antialiased selection:bg-[#0070f3]/30">
      {/* Toast Feedback */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-[#141620] border border-zinc-700/80 text-white text-xs font-semibold shadow-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{feedbackToast}</span>
          </div>
        </div>
      )}

      {/* Top Navbar & Hero com Busca */}
      <FaqHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filteredCount={filteredFaqs.length}
      />

      {/* 3 Cards de Ação Rápida */}
      <FaqQuickCards
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSearchQuery('');
        }}
      />

      {/* Seletor de Categorias */}
      <FaqCategoryTabs
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Lista de Perguntas (Accordion) */}
      <main className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 pb-20 flex-1">
        <FaqAccordionList
          items={filteredFaqs}
          openItems={openItems}
          onToggleItem={toggleItem}
          feedback={feedback}
          onFeedback={handleFeedback}
          onClearFilter={() => {
            setSearchQuery('');
            setSelectedCategory('all');
          }}
        />

        {/* Banner CTA Final */}
        <FaqCtaBanner />
      </main>

      <footer className="w-full border-t border-[#1c1f2a] bg-[#0b0d13] py-6 px-4 text-center text-xs text-zinc-500">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Blox Tradder / UGC Marketplace. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4 text-zinc-400">
            <Link href="/client/home" className="hover:text-white transition-colors">
              Marketplace
            </Link>
            <Link href="/faq" className="text-blue-400 font-semibold hover:text-blue-300 transition-colors">
              Central de Ajuda & FAQ
            </Link>
            <button
              onClick={() => openJivoChat()}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Suporte via Chat
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
