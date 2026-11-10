/**
 * Utilitários de Moeda e Conversão (Dólar USD ⇄ Real BRL)
 * 
 * Moeda base do banco de dados: Real Brasileiro (BRL)
 * Taxa de Câmbio de Referência:
 *   - 1 USD = R$ 5,50 BRL
 *   - 1 BRL ≈ $ 0,1818 USD
 */

export const USD_TO_BRL_RATE = 5.5;
export const BRL_TO_USD_RATE = 1 / 5.5;
export const BRL_TO_ROBUX_RATE = 20; // Depreciado / Compatibilidade legado

export type SupportedCurrency = 'BRL' | 'USD';

/**
 * Converte valor em Dólares (USD) para Reais (BRL)
 */
export function usdToBRL(usd: number | string): number {
  const num = typeof usd === 'string' ? parseFloat(usd.replace(',', '.')) : usd;
  if (isNaN(num) || num < 0) return 0;
  return parseFloat((num * USD_TO_BRL_RATE).toFixed(2));
}

/**
 * Converte valor em Reais (BRL) para Dólares (USD)
 */
export function brlToUSD(brl: number | string): number {
  const num = typeof brl === 'string' ? parseFloat(brl.replace(',', '.')) : brl;
  if (isNaN(num) || num < 0) return 0;
  return parseFloat((num * BRL_TO_USD_RATE).toFixed(2));
}

/**
 * Converte valor em Reais (BRL) para Robux equivalente
 */
export function brlToRobux(brl: number | string): number {
  const num = typeof brl === 'string' ? parseFloat(brl.replace(',', '.')) : brl;
  if (isNaN(num) || num < 0) return 0;
  return Math.round(num * BRL_TO_ROBUX_RATE);
}

/**
 * Converte valor em Robux para Reais (BRL) equivalente
 */
export function robuxToBRL(robux: number | string): number {
  const num = typeof robux === 'string' ? parseFloat(robux.replace(',', '.')) : robux;
  if (isNaN(num) || num < 0) return 0;
  return parseFloat((num * 0.05).toFixed(2));
}

/**
 * Formata um valor numérico para Real Brasileiro (ex: "R$ 49,90")
 */
export function formatBRL(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount.replace(',', '.')) : amount;
  const safeAmount = isNaN(num) ? 0 : num;
  return safeAmount.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata um valor numérico para Dólar Americano (ex: "$ 9.99")
 */
export function formatUSD(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount.replace(',', '.')) : amount;
  const safeAmount = isNaN(num) ? 0 : num;
  return safeAmount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata o valor monetário de acordo com a moeda ativa ('BRL' ou 'USD')
 * O valor passado como parâmetro é sempre o valor base em BRL salvo no banco.
 */
export function formatPriceByCurrency(
  amountInBRL: number | string,
  currency: SupportedCurrency = 'BRL'
): string {
  const numBRL = typeof amountInBRL === 'string' ? parseFloat(amountInBRL.replace(',', '.')) : amountInBRL;
  const safeBrl = isNaN(numBRL) ? 0 : numBRL;

  if (currency === 'USD') {
    const usdValue = brlToUSD(safeBrl);
    return formatUSD(usdValue);
  }

  return formatBRL(safeBrl);
}

/**
 * Retorna tanto o preço na moeda ativa quanto a conversão secundária
 */
export function formatPriceDualCurrency(
  amountInBRL: number | string,
  activeCurrency: SupportedCurrency = 'BRL'
): {
  primary: string;
  secondary: string;
  rawPrimary: number;
  rawSecondary: number;
  activeCurrency: SupportedCurrency;
} {
  const numBRL = typeof amountInBRL === 'string' ? parseFloat(amountInBRL.replace(',', '.')) : amountInBRL;
  const safeBrl = isNaN(numBRL) ? 0 : numBRL;
  const safeUsd = brlToUSD(safeBrl);

  if (activeCurrency === 'USD') {
    return {
      primary: formatUSD(safeUsd),
      secondary: `≈ ${formatBRL(safeBrl)}`,
      rawPrimary: safeUsd,
      rawSecondary: safeBrl,
      activeCurrency: 'USD',
    };
  }

  return {
    primary: formatBRL(safeBrl),
    secondary: `≈ ${formatUSD(safeUsd)}`,
    rawPrimary: safeBrl,
    rawSecondary: safeUsd,
    activeCurrency: 'BRL',
  };
}

/**
 * Formata a quantidade de Robux (ex: "1.000 Robux" ou apenas "1.000")
 */
export function formatRobux(amount: number | string, includeSuffix = true): string {
  const num = typeof amount === 'string' ? parseFloat(amount.replace(',', '.')) : amount;
  const safeAmount = isNaN(num) ? 0 : Math.round(num);
  const formatted = safeAmount.toLocaleString('pt-BR');
  return includeSuffix ? `${formatted} Robux` : formatted;
}
