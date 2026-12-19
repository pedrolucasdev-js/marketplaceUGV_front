'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { TbArrowRight, TbRosetteDiscountCheck, TbBox, TbCoins, TbCreditCard, TbDownload, TbEye, TbHelpCircle, TbLayoutDashboard, TbMessage, TbMessages, TbRocket, TbSearch, TbShieldCheck, TbShoppingBag, TbStar, TbUpload, TbUsers, TbWallet, TbBolt } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { openJivoChat } from '@/lib/jivo';
import Banner from '@/components/banner/banner';
import { NavbarBrand } from '@/components/navbar/navbar-brand';
import { getSalesDestination } from '@/lib/private-routes';
import {
  CountUp,
  Float,
  Marquee,
  Reveal,
  TiltCard,
  staggerChild,
  staggerParent,
} from '@/components/landing/motion';

const awards = [
  ['placa-100k', '100 mil vendas'],
  ['placa-1m', '1 milhão de vendas'],
] as const;

const collection = ['moletom', 'bone', 'caneca', 'pulseira', 'chaveiro'] as const;

const categories = [
  'Acessórios de avatar',
  'Roupas UGC',
  'Armas e equipamentos',
  'Pets e mascotes',
  'Cenários',
  'Veículos',
  'Texturas PBR',
  'Props',
  'Personagens',
  'Animações',
];

const showcase = [
  { src: '/images/landing/item-crown.svg', name: 'Coroa Lendária', tag: 'Acessório', color: 'from-amber-400/30' },
  { src: '/images/landing/item-sword.svg', name: 'Lâmina de Cristal', tag: 'Arma', color: 'from-cyan-400/30' },
  { src: '/images/landing/item-helmet.svg', name: 'Capacete Neon', tag: 'Avatar', color: 'from-violet-400/30' },
  { src: '/images/landing/item-pet.svg', name: 'Pet Jade', tag: 'Mascote', color: 'from-emerald-400/30' },
];

const stats = [
  { value: 100, suffix: '%', label: 'dos arquivos verificados por antivírus antes de publicar' },
  { value: 360, suffix: '°', label: 'de visualização 3D interativa direto no navegador' },
  { value: 2, suffix: ' moedas', label: 'preços em Real e Dólar, com troca em um clique' },
  { value: 24, suffix: '/7', label: 'suporte por chat para compradores e criadores' },
];

const journeys = {
  comprar: {
    label: 'Quero comprar',
    steps: [
      { icon: TbSearch, title: 'Explore o catálogo', text: 'Filtre por categoria, preço e criador para encontrar o item ideal para o seu projeto.' },
      { icon: TbEye, title: 'Veja em 3D', text: 'Gire, aproxime e confira cada detalhe do modelo antes de decidir a compra.' },
      { icon: TbCreditCard, title: 'Pague com segurança', text: 'Checkout protegido pela Stripe, com cupons de desconto e carrinho unificado.' },
      { icon: TbDownload, title: 'Receba na hora', text: 'Os arquivos ficam disponíveis em Meus pedidos logo após a confirmação.' },
    ],
  },
  vender: {
    label: 'Quero vender',
    steps: [
      { icon: TbUsers, title: 'Crie sua conta', text: 'Cadastre-se como criador e monte seu perfil público de vendedor.' },
      { icon: TbUpload, title: 'Publique suas criações', text: 'Envie fotos, vídeo e arquivos 3D. Tudo passa por varredura de segurança.' },
      { icon: TbWallet, title: 'Receba seus ganhos', text: 'Pagamentos repassados pela Stripe Connect direto para a sua conta.' },
      { icon: TbLayoutDashboard, title: 'Acompanhe e cresça', text: 'Painel com vendas, estoque, seguidores, cupons e premiações por marcos.' },
    ],
  },
} as const;

type JourneyKey = keyof typeof journeys;

const features = [
  { icon: TbBox, title: 'Visualizador 3D', text: 'Modelos renderizados em tempo real no navegador, sem instalar nada.' },
  { icon: TbShieldCheck, title: 'Arquivos verificados', text: 'Cada upload é escaneado por antivírus antes de chegar ao comprador.' },
  { icon: TbCreditCard, title: 'Pagamentos Stripe', text: 'Checkout seguro e repasse automático para os criadores.' },
  { icon: TbMessages, title: 'Pedidos personalizados', text: 'Converse com o criador e receba uma proposta sob medida pelo chat.' },
  { icon: TbCoins, title: 'Real e Dólar', text: 'Veja os preços na moeda que preferir, convertidos automaticamente.' },
  { icon: TbStar, title: 'Seguidores e cupons', text: 'Siga seus criadores favoritos e aproveite promoções exclusivas.' },
];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const creatorRef = useRef<HTMLElement>(null);
  const [journey, setJourney] = useState<JourneyKey>('comprar');

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroImageY = useTransform(heroProgress, [0, 1], ['0%', '18%']);
  const heroImageScale = useTransform(heroProgress, [0, 1], [1, 1.12]);
  const heroTextY = useTransform(heroProgress, [0, 1], ['0%', '30%']);

  const { scrollYProgress: creatorProgress } = useScroll({ target: creatorRef, offset: ['start end', 'end start'] });
  const dashboardY = useTransform(creatorProgress, [0, 1], [60, -60]);
  const dashboardRotate = useTransform(creatorProgress, [0, 1], [6, -4]);

  const salesHref = user ? getSalesDestination(user) : '/auth/register';
  const salesLabel = user ? (user.role === 'buyer' ? 'Meu marketplace' : 'Painel de vendas') : 'Criar conta grátis';

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;

      observer.disconnect();
      if (video.paused && video.currentTime === 0) {
        void video.play().catch(() => {
          // Os controles nativos continuam disponíveis se o autoplay for bloqueado.
        });
      }
    }, { threshold: 0.5 });

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-slate-900">
        <motion.div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500"
          style={{ scaleX: progress }}
        />

        {/* Header */}
        <motion.header
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="sticky top-0 z-50 border-b border-slate-200 bg-white/85 backdrop-blur-md"
        >
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <NavbarBrand homeHref="/" appearance="light" />

            <nav aria-label="Seções" className="hidden items-center gap-1 lg:flex">
              {[
                ['#como-funciona', 'Como funciona'],
                ['#recursos', 'Recursos'],
                ['#criadores', 'Para criadores'],
                ['#premiacao', 'Premiações'],
              ].map(([href, label]) => (
                <a key={href} href={href} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-indigo-600">
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/faq"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-indigo-600"
              >
                <TbHelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                <span>Ajuda & FAQ</span>
              </Link>
              {isAuthenticated && user ? (
                <Link
                  href={getSalesDestination(user)}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700"
                >
                  <span>{user.role === 'buyer' ? 'Abrir marketplace' : 'Painel de vendas'}</span>
                  <TbArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-indigo-600"
                  >
                    Entrar
                  </Link>
                  <Link
                    href="/auth/register"
                    className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-indigo-700"
                  >
                    <span>Cadastrar</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </motion.header>

        <main className="flex flex-1 flex-col items-center px-4 pb-14 pt-4 sm:px-8 sm:pb-20 sm:pt-7">
          {/* Hero */}
          <section
            ref={heroRef}
            className="relative isolate grid w-full max-w-7xl overflow-hidden rounded-2xl bg-[#090b16] text-white md:min-h-[36rem] md:grid-cols-2"
          >
            <motion.div
              aria-hidden="true"
              className="absolute -left-24 -top-24 -z-10 size-96 rounded-full bg-indigo-600/40 blur-3xl"
              animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              aria-hidden="true"
              className="absolute bottom-0 left-1/3 -z-10 size-80 rounded-full bg-fuchsia-600/25 blur-3xl"
              animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            />

            <motion.div
              style={{ y: heroTextY }}
              variants={staggerParent}
              initial="hidden"
              animate="show"
              className="relative z-10 px-6 pb-5 pt-10 sm:px-10 md:self-center md:py-16 lg:px-14"
            >
              <motion.span
                variants={staggerChild}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-indigo-200"
              >
                <TbBox className="size-3.5" aria-hidden="true" />
                Marketplace UGC de itens digitais e 3D
              </motion.span>
              <motion.h1
                variants={staggerChild}
                className="mt-5 max-w-xl text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
              >
                Modelos 3D para{' '}
                <span className="text-indigo-300">
                  criar e vender
                </span>
              </motion.h1>
              <motion.p variants={staggerChild} className="mt-5 max-w-md text-base leading-relaxed text-slate-300 sm:text-lg">
                Descubra itens digitais de criadores UGC ou publique suas próprias criações, receba com segurança e acompanhe cada venda.
              </motion.p>
              <motion.div variants={staggerChild} className="mt-8 flex flex-wrap gap-3">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                  <Link
                    href="/client/produtos_view"
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-300 px-5 text-sm font-bold text-indigo-950 shadow-sm transition-colors hover:bg-indigo-200"
                  >
                    <TbShoppingBag aria-hidden="true" className="size-4" />
                    Explorar catálogo
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                  <Link
                    href={salesHref}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 text-sm font-semibold transition-colors hover:bg-white/15"
                  >
                    {salesLabel}
                    <TbArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </motion.div>
              </motion.div>
              <motion.ul variants={staggerChild} className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-400">
                <li className="flex items-center gap-1.5"><TbShieldCheck className="size-4 text-emerald-400" aria-hidden="true" />Arquivos verificados</li>
                <li className="flex items-center gap-1.5"><TbCreditCard className="size-4 text-indigo-300" aria-hidden="true" />Pagamento via Stripe</li>
                <li className="flex items-center gap-1.5"><TbBolt className="size-4 text-amber-300" aria-hidden="true" />Entrega imediata</li>
              </motion.ul>
            </motion.div>

            <div className="relative mx-auto aspect-square w-full max-w-sm md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[53%] md:max-w-none">
              <motion.div
                className="absolute inset-0"
                style={{ y: heroImageY, scale: heroImageScale }}
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.2 }}
              >
                <Image src="/images/hero-wings.jpg" alt="Modelo de asas luminosas" fill priority className="object-contain md:object-cover" sizes="(min-width: 1344px) 680px, (min-width: 768px) 53vw, 384px" />
              </motion.div>
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090b16] via-transparent to-[#090b16]/35 md:bg-gradient-to-r md:from-[#090b16] md:to-transparent" />

              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8, duration: 0.7 }}
                className="absolute bottom-8 right-6 hidden md:block"
              >
                <Float amplitude={10} duration={6}>
                  <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-white/10 p-2.5 pr-4 shadow-2xl backdrop-blur-md">
                    <Image src="/images/landing/item-crown.svg" alt="" width={56} height={56} unoptimized className="size-14 rounded-lg" />
                    <div>
                      <p className="text-xs text-slate-300">Coroa Lendária</p>
                      <p className="text-sm font-bold">Exemplo de item</p>
                    </div>
                  </div>
                </Float>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: -30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1, duration: 0.7 }}
                className="absolute right-10 top-10 hidden md:block"
              >
                <Float amplitude={8} duration={5} delay={1}>
                  <div className="flex items-center gap-2 rounded-md border border-emerald-300/30 bg-emerald-400/15 px-4 py-2 text-xs font-semibold text-emerald-200 backdrop-blur-md">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                    </span>
                    Nova venda realizada
                  </div>
                </Float>
              </motion.div>
            </div>
          </section>

          {/* Categorias */}
          <section aria-label="Tipos de itens" className="mt-10 w-full max-w-7xl">
            <Marquee duration={35}>
              {categories.map((category) => (
                <span key={category} className="flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-600">
                  <TbBox className="size-3.5 text-indigo-500" aria-hidden="true" />
                  {category}
                </span>
              ))}
            </Marquee>
          </section>

          {/* Sobre */}
          <section aria-labelledby="sobre-title" className="mt-20 w-full max-w-7xl sm:mt-28">
            <div className="grid items-end gap-8 md:grid-cols-2">
              <Reveal>
                <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Sobre o marketplace</p>
                <h2 id="sobre-title" className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
                  Um lugar feito para quem cria e para quem coleciona
                </h2>
              </Reveal>
              <Reveal delay={0.15}>
                <p className="text-lg leading-relaxed text-slate-600">
                  Reunimos criadores de conteúdo gerado por usuários (UGC) e compradores em uma vitrine única de modelos 3D,
                  acessórios de avatar e ativos digitais. Cada item tem visualização interativa, arquivos verificados e entrega
                  automática, enquanto os criadores contam com um painel completo para vender, conversar e crescer.
                </p>
              </Reveal>
            </div>

            <motion.div
              variants={staggerParent}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-80px' }}
              className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {stats.map((stat) => (
                <motion.div
                  key={stat.label}
                  variants={staggerChild}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <p className="text-4xl font-extrabold tracking-tight text-slate-900">
                    <CountUp to={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{stat.label}</p>
                </motion.div>
              ))}
            </motion.div>
          </section>

          {/* <section aria-labelledby="vitrine-title" className="mt-20 w-full max-w-7xl sm:mt-28">
            <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Vitrine</p>
                <h2 id="vitrine-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">O que você encontra por aqui</h2>
                <p className="mt-3 max-w-lg text-slate-600">Acessórios, armas, mascotes, roupas e muito mais, prontos para usar nos seus projetos.</p>
              </div>
              <Link href="/client/produtos_view" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                Ver todo o catálogo <TbArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Reveal>

            <motion.div
              variants={staggerParent}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-80px' }}
              className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              {showcase.map((item) => (
                <motion.div key={item.name} variants={staggerChild}>
                  <TiltCard className="group relative overflow-hidden rounded-xl bg-slate-950 shadow-xl shadow-slate-900/10">
                    <Image
                      src={item.src}
                      alt={`Ilustração de ${item.name}`}
                      width={600}
                      height={600}
                      unoptimized
                      className="aspect-square w-full transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t ${item.color} to-transparent p-4 pt-16`}>
                      <span className="rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{item.tag}</span>
                      <p className="mt-2 text-base font-bold text-white sm:text-lg">{item.name}</p>
                    </div>
                  </TiltCard>
                </motion.div>
              ))}
            </motion.div>
          </section> */}

          {/* Como funciona */}
          <section id="como-funciona" aria-labelledby="como-title" className="mt-20 w-full max-w-7xl scroll-mt-28 sm:mt-28">
            <Reveal className="text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Como funciona</p>
              <h2 id="como-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Simples para comprar, completo para vender</h2>
            </Reveal>

            <Reveal delay={0.1} className="mt-8 flex justify-center">
              <div role="tablist" aria-label="Escolha sua jornada" className="relative inline-flex rounded-lg bg-slate-100 p-1.5">
                {(Object.keys(journeys) as JourneyKey[]).map((key) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={journey === key}
                    onClick={() => setJourney(key)}
                    className={`relative z-10 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${journey === key ? 'text-white' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    {journey === key && (
                      <motion.span
                        layoutId="journey-pill"
                        className="absolute inset-0 -z-10 rounded-lg bg-indigo-600 shadow-sm"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    {journeys[key].label}
                  </button>
                ))}
              </div>
            </Reveal>

            <div className="relative mt-10">
              <AnimatePresence mode="wait">
                <motion.ol
                  key={journey}
                  variants={staggerParent}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {journeys[journey].steps.map((step, index) => (
                    <motion.li
                      key={step.title}
                      variants={staggerChild}
                      whileHover={{ y: -6 }}
                      className="relative rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-slate-300"
                    >
                      <span className="absolute right-5 top-4 text-5xl font-black text-slate-100">{String(index + 1).padStart(2, '0')}</span>
                      <span className="relative grid size-12 place-items-center rounded-lg bg-indigo-600 text-white">
                        <step.icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="relative mt-5 text-lg font-bold">{step.title}</h3>
                      <p className="relative mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                    </motion.li>
                  ))}
                </motion.ol>
              </AnimatePresence>
            </div>
          </section>

          {/* Visualizador 3D */}
          <section id="recursos" aria-labelledby="viewer-title" className="mt-20 w-full max-w-7xl scroll-mt-28 sm:mt-28">
            <div className="relative isolate overflow-hidden rounded-2xl bg-[#090b16] px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
              <div aria-hidden="true" className="absolute -right-20 -top-20 -z-10 size-96 rounded-full bg-violet-600/30 blur-3xl" />
              <div className="grid items-center gap-10 lg:grid-cols-2">
                <Reveal>
                  <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">Veja antes de comprar</p>
                  <h2 id="viewer-title" className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                    Cada modelo com visualização 3D interativa
                  </h2>
                  <p className="mt-4 text-slate-300">
                    Gire, aproxime e inspecione a malha, as texturas e os detalhes direto no navegador. Sem surpresas: você sabe
                    exatamente o que está levando.
                  </p>
                  <ul className="mt-6 grid gap-3 text-sm text-slate-200">
                    {['Rotação e zoom livres em tempo real', 'Galeria de fotos e vídeo do produto', 'Miniaturas geradas automaticamente'].map((text) => (
                      <li key={text} className="flex items-center gap-2.5">
                        <TbRosetteDiscountCheck className="size-5 text-indigo-300" aria-hidden="true" />
                        {text}
                      </li>
                    ))}
                  </ul>
                </Reveal>
                <Reveal delay={0.15}>
                  <Float amplitude={8} duration={6}>
                    <TiltCard>
                      <Image
                        src="/images/landing/viewer-3d.svg"
                        alt="Ilustração do visualizador 3D mostrando um cubo em wireframe"
                        width={800}
                        height={560}
                        unoptimized
                        className="w-full rounded-xl shadow-2xl shadow-indigo-900/50 ring-1 ring-white/10"
                      />
                    </TiltCard>
                  </Float>
                </Reveal>
              </div>

              <motion.div
                variants={staggerParent}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-60px' }}
                className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {features.map((feature) => (
                  <motion.div
                    key={feature.title}
                    variants={staggerChild}
                    whileHover={{ y: -4, backgroundColor: 'rgba(255,255,255,0.08)' }}
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-5"
                  >
                    <feature.icon className="size-6 text-indigo-300" aria-hidden="true" />
                    <h3 className="mt-4 font-bold">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{feature.text}</p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>

          {/* Para criadores */}
          <section
            id="criadores"
            ref={creatorRef}
            aria-labelledby="criadores-title"
            className="mt-20 w-full max-w-7xl scroll-mt-28 sm:mt-28"
          >
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <motion.div style={{ y: dashboardY, rotate: dashboardRotate }} className="order-2 lg:order-1">
                <div className="relative">
                  <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-2xl bg-gradient-to-br from-indigo-200 via-violet-200 to-fuchsia-200 blur-2xl" />
                  <Image
                    src="/images/landing/creator-dashboard.svg"
                    alt="Ilustração do painel de vendas do criador com gráficos"
                    width={800}
                    height={560}
                    unoptimized
                    className="w-full rounded-xl shadow-2xl shadow-indigo-500/20"
                  />
                </div>
              </motion.div>
              <Reveal className="order-1 lg:order-2">
                <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Para criadores</p>
                <h2 id="criadores-title" className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                  Transforme suas criações em uma fonte de renda
                </h2>
                <p className="mt-4 text-lg text-slate-600">
                  Publique seus modelos, defina preços e deixe a plataforma cuidar de pagamentos, entrega e segurança. Você foca no que faz de melhor: criar.
                </p>
                <ul className="mt-8 grid gap-4">
                  {[
                    { icon: TbLayoutDashboard, title: 'Painel de vendas completo', text: 'Receita, pedidos, estoque e os itens mais vendidos em um só lugar.' },
                    { icon: TbMessage, title: 'Chat com compradores', text: 'Negocie pedidos personalizados e envie propostas sob medida.' },
                    { icon: TbRocket, title: 'Ferramentas de crescimento', text: 'Cupons, seguidores, banners e parcerias para ampliar seu alcance.' },
                  ].map((item) => (
                    <li key={item.title} className="flex gap-4">
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                        <item.icon className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-bold">{item.title}</h3>
                        <p className="mt-0.5 text-sm text-slate-600">{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="mt-8 inline-block">
                  <Link href={salesHref} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-bold text-white shadow-sm hover:bg-indigo-700">
                    {user ? salesLabel : 'Começar a vender'}
                    <TbArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </motion.div>
              </Reveal>
            </div>
          </section>

          {/* Premiações */}
          <section id="premiacao" aria-labelledby="awards-title" className="mt-24 w-full max-w-5xl scroll-mt-28 text-center sm:mt-32">
            <Reveal className="mx-auto grid max-w-2xl justify-items-center gap-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Reconhecimento</p>
                <h2 id="awards-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Premiação de vendas</h2>
                <p className="mx-auto mt-3 max-w-md text-slate-600">Conheça as placas que celebram os marcos de 100 mil e 1 milhão de vendas.</p>
              </div>
              <video ref={videoRef} className="aspect-video w-full rounded-lg bg-violet-950 object-contain shadow-2xl shadow-violet-900/20" src="/premiacoes-vendedores.mp4" poster="/premiacao/placa-1m.webp" controls muted playsInline preload="none" aria-label="Vídeo da premiação de vendas">
                <a href="/premiacoes-vendedores.mp4">Abrir vídeo da premiação</a>
              </video>
            </Reveal>
            <div className="mx-auto mt-10 grid max-w-4xl gap-8 pr-3 text-left sm:grid-cols-2">
              {awards.map(([file, name], index) => (
                <Reveal key={file} delay={index * 0.12}>
                  <TiltCard className="relative flex min-h-40 items-center rounded-lg border border-white/15 bg-zinc-900 py-6 pl-4 pr-[45%] text-white sm:pl-5">
                    <figure>
                      <figcaption>
                        <p className="text-xs font-medium text-zinc-400">Placa de reconhecimento</p>
                        <p className="mt-2 text-xl font-bold leading-tight tracking-tight">{name}</p>
                      </figcaption>
                    </figure>
                    <Float className="pointer-events-none absolute -right-3 -top-4 bottom-1 w-[48%]" amplitude={6} duration={4 + index}>
                      <Image src={`/premiacao/${file}.png`} fill alt="" className="rotate-6 object-contain object-right shadow-2xl" sizes="(max-width: 639px) 48vw, 208px" />
                    </Float>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <h3 className="mb-5 mt-12 text-center text-2xl font-semibold tracking-tight">Outras premiações</h3>
            </Reveal>
            <motion.div
              variants={staggerParent}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
              className="flex flex-wrap justify-center gap-3"
            >
              {collection.map((file) => (
                <motion.figure
                  key={file}
                  variants={staggerChild}
                  whileHover={{ y: -8, rotate: -2 }}
                  className="w-[calc((100%-0.75rem)/2)] max-w-40 overflow-hidden rounded-lg border border-slate-200 shadow-sm"
                >
                  <Image src={`/premiacao/${file}.webp`} width={900} height={900} alt="Brinde com emblema UGC Creator Devs" className="h-auto w-full" sizes="160px" />
                </motion.figure>
              ))}
            </motion.div>
          </section>

          {/* CTA final */}
          <section aria-labelledby="cta-title" className="mt-24 w-full max-w-7xl sm:mt-32">
            <Reveal>
              <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-14 text-center text-white sm:px-12">
                <motion.div
                  aria-hidden="true"
                  className="absolute -left-10 top-1/2 -z-10 size-72 -translate-y-1/2 rounded-full border-[40px] border-white/10"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                />
                <Float className="absolute right-6 top-6 hidden sm:block" amplitude={10}>
                  <Image src="/images/landing/item-pet.svg" alt="" width={96} height={96} unoptimized className="size-20 rotate-6 rounded-lg shadow-xl" />
                </Float>
                <Float className="absolute bottom-6 left-8 hidden sm:block" amplitude={12} delay={1.5}>
                  <Image src="/images/landing/item-sword.svg" alt="" width={96} height={96} unoptimized className="size-16 -rotate-6 rounded-lg shadow-xl" />
                </Float>
                <h2 id="cta-title" className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
                  Pronto para dar vida às suas criações?
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-indigo-100">
                  Crie sua conta em poucos minutos e comece a comprar ou vender modelos 3D e itens digitais hoje mesmo.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
                    <Link href={salesHref} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-6 text-sm font-bold text-indigo-700 shadow-xl">
                      {salesLabel}
                      <TbArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
                    <Link href="/client/produtos_view" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/40 bg-white/10 px-6 text-sm font-semibold backdrop-blur hover:bg-white/20">
                      <TbShoppingBag className="size-4" aria-hidden="true" />
                      Explorar catálogo
                    </Link>
                  </motion.div>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        <Reveal className="w-full pb-12 sm:pb-16">
          <Banner initialText="Seja um parceiro UGC e monetize suas criações com nossa plataforma dedicada" />
        </Reveal>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-slate-50 pt-12 text-sm text-slate-600">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
            <div className="lg:col-span-2">
              <NavbarBrand homeHref="/" appearance="light" />
              <p className="mt-4 max-w-sm leading-relaxed">
                Marketplace de modelos 3D e itens digitais criados pela comunidade UGC. Compre, venda e cresça com segurança.
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Marketplace</p>
              <ul className="mt-3 grid gap-2">
                <li><Link href="/client/produtos_view" className="hover:text-indigo-600">Explorar catálogo</Link></li>
                <li><a href="#como-funciona" className="hover:text-indigo-600">Como funciona</a></li>
                <li><a href="#premiacao" className="hover:text-indigo-600">Premiações</a></li>
                <li><Link href="/auth/register" className="hover:text-indigo-600">Criar conta</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Ajuda</p>
              <ul className="mt-3 grid gap-2">
                <li><Link href="/faq" className="hover:text-indigo-600">Central de Ajuda & FAQ</Link></li>
                <li><Link href="/parcerias" className="hover:text-indigo-600">Parcerias</Link></li>
                <li>
                  <button onClick={() => openJivoChat()} className="flex cursor-pointer items-center gap-1.5 hover:text-indigo-600">
                    <TbMessage className="size-3.5 text-emerald-600" aria-hidden="true" />
                    Suporte via chat
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-10 max-w-7xl border-t border-slate-200 px-4 py-6 text-center text-xs text-slate-500 sm:px-6 sm:text-left lg:px-8">
            © 2026 · Todos os direitos reservados.
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
