'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Layout,
  Save,
  Check,
  AlertCircle,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  HeroLayoutMode,
  HeroTextAlign,
  HeroSlideItem,
  getStoreHero,
  updateStoreHero,
  uploadImage,
} from '@/lib/api';
import {
  HeroPreview,
  HeroTabLayout,
  HeroTabContent,
  HeroTabButtons,
  HeroTabSlides,
} from '@/components/admin/hero';

export default function AdminHeroPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  // Estados principais da Hero
  const [heroId, setHeroId] = useState<number>(1);
  const [title, setTitle] = useState<string>('Compre itens únicos para publicar no seu projeto.');
  const [subtitle, setSubtitle] = useState<string>(
    'Escolha produtos com estoque exclusivo e licença única para evitar cópias.'
  );
  const [tag, setTag] = useState<string>('PRODUTOS EXCLUSIVOS');
  const [badge, setBadge] = useState<string>('Apenas 1 licença');
  const [buttonText, setButtonText] = useState<string>('Ver exclusivos');
  const [buttonLink, setButtonLink] = useState<string>('/client/produtos_view');
  const [secondaryText, setSecondaryText] = useState<string>('Explorar Mercado UGC');
  const [secondaryLink, setSecondaryLink] = useState<string>('/client/produtos_view');
  const [showSecondaryButton, setShowSecondaryButton] = useState<boolean>(true);

  // Layout & Mídia
  const [layoutMode, setLayoutMode] = useState<HeroLayoutMode>('side_image');
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('/images/hero-wings.jpg');
  const [textAlign, setTextAlign] = useState<HeroTextAlign>('left');
  const [overlayOpacity, setOverlayOpacity] = useState<number>(60);
  const [isActive, setIsActive] = useState<boolean>(true);

  // Carrossel de Múltiplos Slides
  const [slides, setSlides] = useState<HeroSlideItem[]>([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [enableMultiSlide, setEnableMultiSlide] = useState<boolean>(false);

  // Estados de Interface e Carregamento
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [uploadingSlideIndex, setUploadingSlideIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'layout' | 'content' | 'buttons' | 'slides'>('layout');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // Feedback Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const isMasterUser = Boolean(user?.masterrole || user?.role === 'admin');

  // Carrega configuração da Hero do Backend
  useEffect(() => {
    async function loadHeroConfig() {
      setIsLoading(true);
      try {
        const res = await getStoreHero();
        if (res?.data) {
          const data = res.data;
          setHeroId(data.id || 1);
          setTitle(data.title || '');
          setSubtitle(data.subtitle || '');
          setTag(data.tag || '');
          setBadge(data.badge || '');
          setButtonText(data.button_text || 'Ver exclusivos');
          setButtonLink(data.button_link || '/client/produtos_view');
          setSecondaryText(data.secondary_text || '');
          setSecondaryLink(data.secondary_link || '');
          setShowSecondaryButton(Boolean(data.secondary_text));
          setLayoutMode(data.layout_mode || 'side_image');
          setBannerUrl(data.banner_url || '');
          setImageUrl(data.image_url || '/images/hero-wings.jpg');
          setTextAlign(data.text_align || 'left');
          setOverlayOpacity(typeof data.overlay_opacity === 'number' ? data.overlay_opacity : 60);
          setIsActive(data.is_active !== undefined ? data.is_active : true);

          if (data.slides_json) {
            try {
              const parsedSlides = JSON.parse(data.slides_json);
              if (Array.isArray(parsedSlides) && parsedSlides.length > 0) {
                setSlides(parsedSlides);
                setEnableMultiSlide(true);
              }
            } catch {
              setSlides([]);
            }
          }
        }
      } catch (err: unknown) {
        console.error('Erro ao carregar Hero:', err);
      } finally {
        setIsLoading(false);
      }
    }

    if (isAuthenticated) {
      loadHeroConfig();
    }
  }, [isAuthenticated]);

  // Upload de Banner Panorâmico de Fundo
  const handleBannerUpload = async (file: File) => {
    setIsUploadingBanner(true);
    try {
      const res = await uploadImage(file);
      setBannerUrl(res.url);
      showToast('success', 'Banner de fundo carregado com sucesso!');
    } catch {
      showToast('error', 'Falha ao enviar o banner. Verifique o tamanho do arquivo.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  // Upload de Imagem de Destaque 3D (Canto)
  const handleImageUpload = async (file: File) => {
    setIsUploadingImage(true);
    try {
      const res = await uploadImage(file);
      setImageUrl(res.url);
      showToast('success', 'Imagem única de destaque carregada com sucesso!');
    } catch {
      showToast('error', 'Falha ao enviar imagem. Verifique o formato.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Upload de Imagem de Slide Específico por Arquivo
  const handleSlideImageUpload = async (index: number, file: File) => {
    setUploadingSlideIndex(index);
    try {
      const res = await uploadImage(file);
      setSlides((prev) =>
        prev.map((item, i) => (i === index ? { ...item, image: res.url } : item))
      );
      showToast('success', `Foto do Slide #${index + 1} enviada com sucesso!`);
    } catch {
      showToast('error', 'Falha ao enviar arquivo do slide.');
    } finally {
      setUploadingSlideIndex(null);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showToast('error', 'O título principal da hero não pode ficar vazio.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        tag: tag.trim(),
        badge: badge.trim(),
        button_text: buttonText.trim(),
        button_link: buttonLink.trim(),
        secondary_text: showSecondaryButton ? secondaryText.trim() : '',
        secondary_link: showSecondaryButton ? secondaryLink.trim() : '',
        layout_mode: layoutMode,
        banner_url: bannerUrl.trim(),
        image_url: imageUrl.trim(),
        text_align: textAlign,
        overlay_opacity: overlayOpacity,
        is_active: isActive,
        slides_json: enableMultiSlide && slides.length > 0 ? JSON.stringify(slides) : null,
      };

      const res = await updateStoreHero(payload);
      showToast('success', res.message || 'Hero page da loja atualizada com sucesso!');
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(
        'error',
        error?.message || 'Erro ao salvar alterações da Hero. Verifique suas permissões de Master.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Adicionar novo slide ao carrossel
  const handleAddSlide = () => {
    const newSlide: HeroSlideItem = {
      tag: 'NOVA CAMPANHA',
      title: 'Título do Destaque UGC',
      subtitle: 'Descrição detalhada dos produtos e coleções temáticas da loja.',
      buttonText: 'Ver Coleção',
      buttonLink: '/client/produtos_view',
      secondaryText: 'Explorar',
      secondaryLink: '/client/produtos_view',
      image: imageUrl || '/images/hero-wings.jpg',
      badge: 'Exclusivo',
      layoutMode: layoutMode,
      textAlign: textAlign,
    };
    const updated = [...slides, newSlide];
    setSlides(updated);
    setActiveSlideIndex(updated.length - 1);
    setEnableMultiSlide(true);
    showToast('success', 'Novo slide adicionado!');
  };

  // Remover slide do carrossel
  const handleRemoveSlide = (idx: number) => {
    const updated = slides.filter((_, i) => i !== idx);
    setSlides(updated);
    if (activeSlideIndex >= updated.length) {
      setActiveSlideIndex(Math.max(0, updated.length - 1));
    }
    if (updated.length === 0) {
      setEnableMultiSlide(false);
    }
  };

  // Tela de bloqueio caso não seja Master User
  if (!isAuthLoading && isAuthenticated && !isMasterUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Acesso Exclusivo: Usuário Master
            </h1>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              A personalização visual completa da Hero Page da loja exige permissão de{' '}
              <strong className="text-slate-700">Master User (masterrole ativo)</strong>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-left space-y-1.5">
            <div className="flex items-center gap-1.5 text-slate-700 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Controle de Acesso Web Seguro</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Solicite ao administrador da plataforma para habilitar a flag{' '}
              <code className="text-indigo-600 font-mono">masterrole: true</code> no seu cadastro.
            </p>
          </div>
          <Link
            href="/admin/dashboard"
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Toast Feedback Flutuante */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-4 fade-in duration-200">
          <div
            className={`px-4 py-3 rounded-2xl border text-xs font-bold shadow-2xl flex items-center gap-2.5 backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-emerald-500/90 text-white border-emerald-400'
                : 'bg-rose-500/90 text-white border-rose-400'
            }`}
          >
            {toast.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Topo do Painel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Editor da Hero Page da Loja
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalize todo o destaque visual principal da loja: banner de fundo, imagem única no
              canto, textos, botões e múltiplos slides.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-auto">
          <Link
            href="/client/produtos_view"
            target="_blank"
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:bg-slate-50 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            title="Ver loja ao vivo em nova aba"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ver na Loja</span>
          </Link>

          <button
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Salvar Alterações</span>
          </button>
        </div>
      </div>

      {/* Hero Preview Interativo */}
      <HeroPreview
        previewDevice={previewDevice}
        setPreviewDevice={setPreviewDevice}
        layoutMode={layoutMode}
        bannerUrl={bannerUrl}
        imageUrl={imageUrl}
        overlayOpacity={overlayOpacity}
        textAlign={textAlign}
        tag={tag}
        badge={badge}
        title={title}
        subtitle={subtitle}
        buttonText={buttonText}
        buttonLink={buttonLink}
        showSecondaryButton={showSecondaryButton}
        secondaryText={secondaryText}
      />

      {/* Painel de Abas e Configuração */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
        {/* Navegação de Abas */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 overflow-x-auto no-scrollbar">
          {[
            { id: 'layout', label: '1. Layout & Mídia' },
            { id: 'content', label: '2. Textos & Mensagens' },
            { id: 'buttons', label: '3. Botões & Links' },
            { id: 'slides', label: `4. Carrossel (${slides.length} slides)` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Conteúdo da Aba Ativa */}
        {activeTab === 'layout' && (
          <HeroTabLayout
            layoutMode={layoutMode}
            setLayoutMode={setLayoutMode}
            bannerUrl={bannerUrl}
            setBannerUrl={setBannerUrl}
            imageUrl={imageUrl}
            setImageUrl={setImageUrl}
            overlayOpacity={overlayOpacity}
            setOverlayOpacity={setOverlayOpacity}
            textAlign={textAlign}
            setTextAlign={setTextAlign}
            isUploadingBanner={isUploadingBanner}
            onBannerUpload={handleBannerUpload}
            isUploadingImage={isUploadingImage}
            onImageUpload={handleImageUpload}
          />
        )}

        {activeTab === 'content' && (
          <HeroTabContent
            tag={tag}
            setTag={setTag}
            badge={badge}
            setBadge={setBadge}
            title={title}
            setTitle={setTitle}
            subtitle={subtitle}
            setSubtitle={setSubtitle}
          />
        )}

        {activeTab === 'buttons' && (
          <HeroTabButtons
            buttonText={buttonText}
            setButtonText={setButtonText}
            buttonLink={buttonLink}
            setButtonLink={setButtonLink}
            showSecondaryButton={showSecondaryButton}
            setShowSecondaryButton={setShowSecondaryButton}
            secondaryText={secondaryText}
            setSecondaryText={setSecondaryText}
            secondaryLink={secondaryLink}
            setSecondaryLink={setSecondaryLink}
          />
        )}

        {activeTab === 'slides' && (
          <HeroTabSlides
            slides={slides}
            setSlides={setSlides}
            onAddSlide={handleAddSlide}
            onRemoveSlide={handleRemoveSlide}
            onPreviewSlide={(s, idx) => {
              setTitle(s.title);
              setSubtitle(s.subtitle || '');
              setTag(s.tag || '');
              setBadge(s.badge || '');
              setButtonText(s.buttonText || 'Ver');
              setButtonLink(s.buttonLink || '/client/produtos_view');
              setImageUrl(s.image || imageUrl);
              showToast('success', `Visualizando Slide #${idx + 1}`);
            }}
            uploadingSlideIndex={uploadingSlideIndex}
            onSlideImageUpload={handleSlideImageUpload}
          />
        )}
      </div>
    </div>
  );
}
