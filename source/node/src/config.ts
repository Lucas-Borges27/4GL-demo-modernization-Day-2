/**
 * Valores de negocio que no 4GL estavam fixos no programa (AS-IS, risco 4).
 * Centralizados aqui para virarem parametros.
 */

/** RN-02 (d4_orders.4gl:166): previa do pedido = soma dos itens x 1.10. */
export const PREVIEW_FACTOR = 1.1;

/** RN-03 (d4_orders.4gl:466-467): imposto 6,5% e frete 3,5% sobre o subtotal. */
export const SALES_TAX_RATE = 0.065;
export const SHIPPING_RATE = 0.035;

/** RN-05 (d4_globals.4gl:12): p_items ARRAY[10] - maximo de 10 itens por pedido. */
export const MAX_ORDER_ITEMS = 10;

/** Dados da empresa impressos na fatura (d4_orders.4gl:422-425). */
export const COMPANY = {
  name: 'West Coast Wholesalers, Inc.',
  address1: '1400 Hanbonon Drive',
  address2: 'Menlo Park, CA  94025'
};

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
