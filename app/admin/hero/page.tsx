'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminPageHeader, adminButton } from '@/components/admin/admin-page';
import { TbArrowLeft, TbDeviceFloppy, TbCheck, TbAlertCircle, TbLoader2, TbExternalLink, TbShieldCheck, TbLock } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import {
  HeroLayoutMode,
  HeroTextAlign,
  HeroSlideItem,
  getStoreHero,
  updateStoreHero,
  uploadImage,
  uploadHeroMedia,
} from '@/lib/api';
import {
  HeroPreview,
  HeroTabLayout,
  HeroTabContent,
  HeroTabButtons,
  HeroTabSlides,
} from '@/components/admin/hero';

export default function AdminHeroPage() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  // Estados principais da Hero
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
  const [previewSlideIndex, setPreviewSlideIndex] = useState<number | null>(null);
  const [enableMultiSlide, setEnableMultiSlide] = useState<boolean>(false);

  // Estados de Interface e Carregamento
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState(false);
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

  const isUploading = isUploadingBanner || isUploadingImage || uploadingSlideIndex !== null;
  const editorDisabled = isAuthLoading || !isAuthenticated || !isMasterUser || isLoading || loadFailed;
  const previewSlide = activeTab === 'slides' && previewSlideIndex !== null ? slides[previewSlideIndex] : undefined;

  // Carrega configuração da Hero do Backend
  useEffect(() => {
    async function loadHeroConfig() {
      setIsLoading(true);
      setLoadFailed(false);
      try {
        const res = await getStoreHero();
        if (!res?.success || !res.data) throw new Error('Configuração indisponível');
        const data = res.data;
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
      } catch (err: unknown) {
        setLoadFailed(true);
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
    setPreviewSlideIndex(index);
    setUploadingSlideIndex(index);
    try {
      const res = await uploadHeroMedia(file);
      setSlides((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          return (item.layoutMode || layoutMode) === 'banner_background'
            ? { ...item, image: res.url, banner: res.url }
            : { ...item, image: res.url };
        })
      );
      showToast('success', `Arquivo do slide #${index + 1} enviado. Clique em Salvar Alterações para publicar.`);
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Falha ao enviar arquivo do slide.');
    } finally {
      setUploadingSlideIndex(null);
    }
  };

  const handleSave = async () => {
    if (editorDisabled || isSaving || isUploading) return;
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
      if (!res.success) throw new Error(res.message);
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
      image: layoutMode === 'banner_background' ? bannerUrl : imageUrl,
      badge: 'Exclusivo',
      layoutMode: layoutMode,
      textAlign: textAlign,
    };
    const updated = [...slides, newSlide];
    setSlides(updated);
    setPreviewSlideIndex(updated.length - 1);
    setEnableMultiSlide(true);
    showToast('success', 'Novo slide adicionado!');
  };

  // Remover slide do carrossel
  const handleRemoveSlide = (idx: number) => {
    const updated = slides.filter((_, i) => i !== idx);
    setSlides(updated);
    setPreviewSlideIndex((current) => {
      if (current === null || current === idx) return null;
      return current > idx ? current - 1 : current;
    });
    if (updated.length === 0) {
      setEnableMultiSlide(false);
    }
  };

  // Tela de bloqueio caso não seja Master User
  if (!isAuthLoading && isAuthenticated && !isMasterUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl border border-border p-8 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <TbLock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">
              Acesso Exclusivo: Usuário Master
            </h1>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              A personalização visual completa da Hero Page da loja exige permissão de{' '}
              <strong className="text-foreground">Master User (masterrole ativo)</strong>.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-muted/50 border border-border text-xs text-muted-foreground text-left space-y-1.5">
            <div className="flex items-center gap-1.5 text-foreground font-semibold">
              <TbShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Controle de Acesso Web Seguro</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Solicite ao administrador da plataforma para habilitar a flag{' '}
              <code className="text-indigo-600 font-mono">masterrole: true</code> no seu cadastro.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Toast Feedback Flutuante */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-4 fade-in duration-200">
          <div
            className={`px-4 py-3 rounded-xl border text-xs font-semibold shadow-2xl flex items-center gap-2.5 backdrop-blur-md ${toast.type === 'success'
              ? 'bg-emerald-500/90 text-white border-emerald-400'
              : 'bg-rose-500/90 text-white border-rose-400'
              }`}
          >
            {toast.type === 'success' ? (
              <TbCheck className="w-4 h-4 shrink-0" />
            ) : (
              <TbAlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <AdminPageHeader
        title="Hero da loja"
        description="Personalize o destaque principal da loja: banner de fundo, imagem no canto, textos, botões e slides."
        actions={
          <>
            <Link href="/client/produtos_view" target="_blank" className={adminButton.secondary} title="Ver loja ao vivo em nova aba">
              <TbExternalLink aria-hidden="true" className="size-3.5" />
              Ver na loja
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={editorDisabled || isSaving || isUploading}
              className={adminButton.primary}
            >
              {isSaving ? <TbLoader2 aria-hidden="true" className="size-3.5 animate-spin" /> : <TbDeviceFloppy aria-hidden="true" className="size-3.5" />}
              Salvar alterações
            </button>
          </>
        }
      />

      {loadFailed && (
        <p role="alert" className="text-sm text-rose-700">
          Não foi possível carregar a Hero Page. Recarregue a página para tentar novamente.
        </p>
      )}

      {previewSlide && (
        <button type="button" onClick={() => setPreviewSlideIndex(null)} className="text-sm font-semibold text-indigo-600">
          Voltar à prévia do banner principal
        </button>
      )}

      {/* Hero Preview Interativo */}
      <HeroPreview
        showText={previewSlide?.showText !== false}
        previewDevice={previewDevice}
        setPreviewDevice={setPreviewDevice}
        layoutMode={previewSlide?.layoutMode || layoutMode}
        bannerUrl={previewSlide?.banner || previewSlide?.image || bannerUrl}
        imageUrl={previewSlide?.image || imageUrl}
        overlayOpacity={previewSlide?.overlayOpacity ?? overlayOpacity}
        textAlign={previewSlide?.textAlign || textAlign}
        tag={previewSlide ? previewSlide.tag || 'DESTAQUE' : tag}
        badge={previewSlide?.badge || badge}
        title={previewSlide?.title || title}
        subtitle={previewSlide ? previewSlide.subtitle || '' : subtitle}
        buttonText={previewSlide?.buttonText || buttonText}
        buttonLink={previewSlide?.buttonLink || buttonLink}
        showSecondaryButton={previewSlide ? Boolean(previewSlide.secondaryText && previewSlide.secondaryLink) : showSecondaryButton}
        secondaryText={previewSlide ? previewSlide.secondaryText || '' : secondaryText}
      />

      {/* Painel de Abas e Configuração */}
      <fieldset disabled={editorDisabled || isSaving || isUploading} className="min-w-0 bg-card rounded-xl border border-border p-4 sm:p-6 shadow-xs space-y-6 disabled:opacity-70">
        {/* Navegação de Abas */}
        <div className="flex items-center gap-2 border-b border-border pb-3 overflow-x-auto no-scrollbar">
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
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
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
            onPreviewSlide={(_, idx) => setPreviewSlideIndex(idx)}
            uploadingSlideIndex={uploadingSlideIndex}
            onSlideImageUpload={handleSlideImageUpload}
          />
        )}
      </fieldset>
    </div>
  );
}
