import React from 'react';
import Link from 'next/link';
import { TbCreditCard, TbBolt, TbShieldCheck, TbHeadphones, TbHelpCircle, TbArrowRight, TbMessage, TbPalette } from 'react-icons/tb';
import { openJivoChat } from '@/lib/jivo';
import { FaqCategoryOption, FaqItem } from './types';

export const FAQ_CATEGORIES: FaqCategoryOption[] = [
  { id: 'all', label: 'Todas as Perguntas', icon: TbHelpCircle },
  { id: 'compras', label: 'Compras & Pagamentos', icon: TbCreditCard },
  { id: 'entrega', label: 'Entrega Digital & Downloads', icon: TbBolt },
  { id: 'criadores', label: 'Criadores & Vendas', icon: TbPalette },
  { id: 'seguranca', label: 'Segurança & Conta', icon: TbShieldCheck },
  { id: 'suporte', label: 'Atendimento & Chat Jivo', icon: TbHeadphones },
];

export const FAQ_ITEMS: FaqItem[] = [
  // COMPRAS & PAGAMENTOS
  {
    id: 'compras-1',
    category: 'compras',
    categoryLabel: 'Compras & Pagamentos',
    question: 'Como funciona a compra de itens na plataforma?',
    tags: ['comprar', 'carrinho', 'pix', 'pagamento', 'cartao'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Comprar itens na plataforma é simples, rápido e 100% seguro:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-zinc-300">
          <li>
            Navegue pelo nosso catálogo no <strong className="text-white">Marketplace de Itens Digitais</strong> e adicione os itens desejados ao carrinho.
          </li>
          <li>
            Acesse seu carrinho de compras e selecione os itens que deseja finalizar.
          </li>
          <li>
            Escolha a forma de pagamento (Cartão via Stripe ou Carteira com liberação imediata).
          </li>
          <li>
            Após a confirmação automática do pagamento, seu pedido é processado e liberado para download imediatamente.
          </li>
        </ol>
        <div className="pt-1 flex items-center gap-2">
          <Link
            href="/client/home"
            className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold"
          >
            <span>Explorar Mercado de Itens</span>
            <TbArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    ),
  },
  {
    id: 'compras-2',
    category: 'compras',
    categoryLabel: 'Compras & Pagamentos',
    question: 'Quais formas de pagamento são aceitas e a aprovação é imediata?',
    tags: ['stripe', 'cartao', 'pagamentos', 'aprovacao', 'tempo'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Aceitamos pagamentos via <strong className="text-emerald-400">Stripe Checkout (Cartão de Crédito/Débito, Apple Pay, Google Pay)</strong> com compensação instantânea e segurança de ponta. Em poucos segundos após o pagamento, seus arquivos são liberados.
        </p>
        <p>
          Você também pode alternar entre a exibição de preços em <strong className="text-white">Reais (R$)</strong> ou <strong className="text-white">Dólares (USD)</strong> usando o seletor no topo da página.
        </p>
      </div>
    ),
  },
  {
    id: 'compras-3',
    category: 'compras',
    categoryLabel: 'Compras & Pagamentos',
    question: 'Como funciona a conversão entre Real (R$) e Dólar (USD)?',
    tags: ['moeda', 'dolar', 'conversao', 'brl', 'usd', 'cotacao'],
    answer: (
      <div className="space-y-2 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          A plataforma possui um conversor dinâmico e transparente que calcula a paridade em tempo real entre o valor em Reais (R$) e Dólares Americanos (USD).
        </p>
        <p>
          Dessa forma, tanto compradores quanto criadores internacionais conseguem visualizar os valores de forma clara e acessível.
        </p>
      </div>
    ),
  },

  // ENTREGA DIGITAL & DOWNLOADS
  {
    id: 'entrega-1',
    category: 'entrega',
    categoryLabel: 'Entrega Digital & Downloads',
    question: 'Como e quando recebo meus arquivos após o pagamento?',
    tags: ['entrega', 'download', 'arquivos', 'modelos 3d', 'zip'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          A entrega dos arquivos e modelos 3D é realizada de forma 100% digital e imediata:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li>
            Assim que o pagamento é aprovado, o item aparece na sua aba <strong className="text-white">Meus Pedidos</strong> com status de Concluído.
          </li>
          <li>
            Você pode visualizar os detalhes da compra e realizar o download dos arquivos 3D e pacotes compactados (.ZIP) diretamente no seu painel.
          </li>
          <li>
            O acesso aos downloads fica permanentemente disponível na sua conta.
          </li>
        </ul>
        <div className="pt-1 flex items-center gap-2">
          <Link
            href="/client/pedidos"
            className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold"
          >
            <span>Ver Meus Pedidos</span>
            <TbArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    ),
  },
  {
    id: 'entrega-2',
    category: 'entrega',
    categoryLabel: 'Entrega Digital & Downloads',
    question: 'O que fazer se houver algum problema ao baixar os arquivos?',
    tags: ['atraso', 'problema', 'ajuda', 'suporte', 'download'],
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Não se preocupe! Todas as compras contam com <strong className="text-emerald-400">Garantia Total de Entrega</strong>. Se houver qualquer dúvida ou problema no download do arquivo:
        </p>
        <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/20 text-blue-200">
          <p className="font-semibold mb-1">Fale com o suporte imediato no JivoChat:</p>
          <p className="text-xs">
            Basta clicar no botão <strong className="text-white">&quot;Iniciar Chat&quot;</strong> no canto inferior direito da tela e informar o número do seu pedido. Nosso operador resolverá em tempo real.
          </p>
        </div>
        <button
          onClick={() => openJivoChat()}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer"
        >
          Abrir Chat de Suporte Agora
        </button>
      </div>
    ),
  },

  // CRIADORES & VENDAS
  {
    id: 'criadores-1',
    category: 'criadores',
    categoryLabel: 'Criadores & Vendas',
    question: 'Como me cadastrar como Criador e começar a vender?',
    tags: ['vender', 'criador', 'cadastro', 'painel', 'modelo 3d'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Qualquer artista ou modelador 3D pode monetizar suas criações e modelos na nossa plataforma:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-zinc-300">
          <li>Crie sua conta na plataforma escolhendo o papel de Criador / Vendedor ou acesse seu painel.</li>
          <li>Cadastre sua chave PIX, conta bancária ou Stripe Connect no seu perfil para receber os repasses.</li>
          <li>Faça o upload do seu produto com fotos (frontal, traseira), descrição, categoria e arquivos 3D (.glb, .fbx, .obj, .zip).</li>
          <li>Acompanhe gráficos em tempo real de faturamento, quantidade vendida e rankings no seu painel.</li>
        </ol>
        <div className="pt-1 flex items-center gap-2">
          <Link
            href="/admin/produtos"
            className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold"
          >
            <span>Publicar Novo Modelo 3D</span>
            <TbArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    ),
  },
  {
    id: 'criadores-2',
    category: 'criadores',
    categoryLabel: 'Criadores & Vendas',
    question: 'Quanto o criador recebe pelas vendas dos seus itens?',
    tags: ['repasse', 'faturamento', 'ganhos', 'lucro'],
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          O criador recebe o repasse integral do valor anunciado em suas criações:
        </p>
        <div className="p-3.5 rounded-xl bg-[#12141c] border border-emerald-500/30">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
            Repasse ao Criador
          </span>
          <span className="text-2xl font-black text-white">100%</span>
          <p className="text-[11px] text-zinc-400 mt-1">
            Você recebe o valor total estabelecido no seu produto diretamente na sua conta cadastrada.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'criadores-3',
    category: 'criadores',
    categoryLabel: 'Criadores & Vendas',
    question: 'Como e quando recebo os pagamentos das minhas vendas?',
    tags: ['saque', 'pix', 'stripe', 'faturamento', 'repasse', 'data'],
    answer: (
      <div className="space-y-2 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Os repasses são feitos de acordo com as preferências cadastradas no seu perfil (Stripe Connect, PIX ou Transferência Bancária). Você pode acompanhar todas as vendas em tempo real na aba <strong className="text-white">Painel do Criador</strong>, com gráficos de receitas diárias, semanais e mensais.
        </p>
        <p>
          Não há burocracia nem retenção de saldo: você tem total visibilidade de cada venda faturada.
        </p>
      </div>
    ),
  },

  // SEGURANÇA & CONTA
  {
    id: 'seguranca-1',
    category: 'seguranca',
    categoryLabel: 'Segurança & Conta',
    question: 'Meus dados e credenciais de pagamento estão seguros?',
    tags: ['seguranca', 'privacidade', 'criptografia', 'stripe'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 flex items-start gap-2.5">
          <TbShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-emerald-300">Privacidade e Proteção de Dados</strong>
            <p className="text-xs text-emerald-200/90 mt-0.5">
              Nossa plataforma utiliza criptografia SSL de ponta a ponta e processamento de pagamentos seguro via Stripe. Suas credenciais financeiras nunca são armazenadas diretamente em nossos servidores.
            </p>
          </div>
        </div>
        <p>
          Seus arquivos digitais e modelos 3D contam com links de download seguros e autenticados.
        </p>
      </div>
    ),
  },
  {
    id: 'seguranca-2',
    category: 'seguranca',
    categoryLabel: 'Segurança & Conta',
    question: 'Como funciona a política de garantia e reembolso?',
    tags: ['reembolso', 'cancelamento', 'garantia', 'devolucao'],
    answer: (
      <div className="space-y-2 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Se por algum motivo o produto adquirido apresentar qualquer defeito técnico, não puder ser ativado ou houver duplicidade no pagamento, nosso suporte fará a análise imediata e efetuará o <strong className="text-emerald-400">reembolso integral via PIX</strong>.
        </p>
        <p>
          Para acionar a garantia, basta abrir o chat do JivoChat no canto da tela informando o número do seu pedido.
        </p>
      </div>
    ),
  },

  // ATENDIMENTO & SUPORTE JIVO
  {
    id: 'suporte-1',
    category: 'suporte',
    categoryLabel: 'Atendimento & Chat Jivo',
    question: 'Como falar com um atendente humano no chat agora?',
    tags: ['chat', 'jivo', 'atendente', 'humano', 'ao vivo', 'suporte'],
    popular: true,
    answer: (
      <div className="space-y-3 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Nosso suporte é realizado através do <strong className="text-white">JivoChat</strong> integrado ao sistema. Você pode acioná-lo de duas formas:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li>
            Clicando no botão azul flutuante que fica fixo no canto inferior direito de qualquer tela.
          </li>
          <li>
            Ou clicando diretamente no botão abaixo:
          </li>
        </ul>
        <div className="pt-2">
          <button
            onClick={() => openJivoChat()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/25 transition-all cursor-pointer active:scale-95"
          >
            <TbMessage className="w-4 h-4" />
            <span>Abrir Janela do JivoChat</span>
          </button>
        </div>
      </div>
    ),
  },
  {
    id: 'suporte-2',
    category: 'suporte',
    categoryLabel: 'Atendimento & Chat Jivo',
    question: 'Quais são os horários de atendimento da equipe de suporte?',
    tags: ['horario', 'funcionamento', 'domingo', 'atendimento'],
    answer: (
      <div className="space-y-2 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Nossa equipe de atendimento no chat ao vivo funciona todos os dias, de <strong className="text-white">segunda a domingo, das 08h00 às 23h00 (horário de Brasília)</strong>.
        </p>
        <p>
          Mesmo fora do horário comercial, você pode deixar uma mensagem pelo chat com seu e-mail que responderemos logo no início do turno seguinte.
        </p>
      </div>
    ),
  },
  {
    id: 'suporte-3',
    category: 'suporte',
    categoryLabel: 'Atendimento & Chat Jivo',
    question: 'O chat armazena minhas informações de cliente automaticamente?',
    tags: ['dados', 'privacidade', 'historico', 'chat'],
    answer: (
      <div className="space-y-2 text-zinc-300 text-xs sm:text-sm leading-relaxed">
        <p>
          Sim! Quando você está conectado na sua conta, nossa integração com o JivoChat sincroniza seu nome de usuário e identificador de conta. Isso permite que nossos agentes já vejam quem você é e localizem seus pedidos sem você precisar digitar tudo novamente.
        </p>
      </div>
    ),
  },
];

