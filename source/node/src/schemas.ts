import { z } from 'zod';

const optText = (max: number) =>
  z
    .string()
    .max(max)
    .nullish()
    .transform((v) => (v === undefined || v === null || v.trim() === '' ? null : v.trim()));

/** Campos de custform.per (f001..f008, a0). customer_num e NOENTRY (SERIAL): nunca vem do cliente. */
export const customerBody = z.object({
  fname: optText(15),
  lname: optText(15),
  company: optText(20),
  address1: optText(20),
  address2: optText(20),
  city: optText(15),
  // custform.per: a0 = customer.state, UPSHIFT (normalizacao para maiusculas)
  state: z
    .string()
    .trim()
    .max(2)
    .nullish()
    .transform((v) => (v ? v.toUpperCase() : null)),
  zipcode: optText(5),
  phone: optText(18)
});
export type CustomerBody = z.infer<typeof customerBody>;

const page = z.coerce.number().int().min(1).default(1);
const size = z.coerce.number().int().min(1).max(100).default(20);
const filter = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

export const customerListQuery = z.object({
  page,
  size,
  customerNum: z.coerce.number().int().positive().optional(),
  fname: filter,
  lname: filter,
  company: filter,
  address1: filter,
  address2: filter,
  city: filter,
  state: filter,
  zipcode: filter,
  phone: filter
});

export const idParam = z.object({ id: z.coerce.number().int().positive() });

/** RN-04 (d4_orders.4gl:92-102): stock_num, manu_code e quantity obrigatorios. */
export const orderItemBody = z.object({
  stockNum: z.number({ required_error: 'stockNum is required', invalid_type_error: 'stockNum must be a number' })
    .int()
    .positive(),
  manuCode: z
    .string({ required_error: 'manuCode is required' })
    .trim()
    .min(1, 'manuCode is required')
    .max(3)
    .transform((v) => v.toUpperCase()), // UPSHIFT (orderform.per a1)
  quantity: z
    .number({ required_error: 'quantity is required', invalid_type_error: 'quantity must be a number' })
    .int()
    .min(0)
    .max(32767) // items.quantity SMALLINT
});

export const orderBody = z.object({
  customerNum: z.number({ required_error: 'customerNum is required' }).int().positive(),
  orderDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'orderDate must be YYYY-MM-DD')
    .optional(),
  poNum: optText(10),
  shipInstruct: optText(40),
  items: z.array(orderItemBody, { required_error: 'items is required' }).min(1, 'at least one item is required')
});
export type OrderBody = z.infer<typeof orderBody>;

export const orderListQuery = z.object({
  page,
  size,
  customerNum: z.coerce.number().int().positive().optional()
});

export const stockListQuery = z.object({
  page,
  size,
  stockNum: z.coerce.number().int().positive().optional(),
  description: filter,
  manuCode: filter
});

export const stockParams = z.object({
  stockNum: z.coerce.number().int().positive(),
  manuCode: z
    .string()
    .trim()
    .min(1)
    .max(3)
    .transform((v) => v.toUpperCase())
});

// ---------------------------------------------------------------------------
// Opcoes que no 4GL eram stubs ("This option has not been implemented").
// Regras abaixo sao NOVAS (sem origem no codigo 4GL) - ver README.
// ---------------------------------------------------------------------------

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((s) => {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, 'invalid calendar date');

/** Campo opcional que distingue ausente (undefined = nao altera) de null (limpa a coluna). */
const patchText = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v === null || v.trim() === '' ? null : v.trim()));

/** Update-order (d4_orders.4gl:144-148, menu "Enter shipping or payment data"). */
export const orderPatch = z
  .object({
    shipInstruct: patchText(40),
    backlog: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.enum(['y', 'n'], { errorMap: () => ({ message: "backlog must be 'y' or 'n'" }) }))
      .nullable()
      .optional(),
    shipDate: isoDate.nullable().optional(),
    shipWeight: z.number().min(0).max(999999.99).multipleOf(0.01).nullable().optional(), // DECIMAL(8,2)
    shipCharge: z.number().min(0).max(9999.99).multipleOf(0.01).nullable().optional(), // MONEY(6)
    paidDate: isoDate.nullable().optional()
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), { message: 'at least one field is required' });
export type OrderPatch = z.infer<typeof orderPatch>;

/** Stock (d4_stock.4gl): colunas de stock (CHAR sem espacos, MONEY(6)). */
export const stockBody = z.object({
  description: optText(15),
  unitPrice: z
    .number({ required_error: 'unitPrice is required', invalid_type_error: 'unitPrice must be a number' })
    .min(0)
    .max(9999.99)
    .multipleOf(0.01, 'unitPrice accepts at most 2 decimals'),
  unit: optText(4),
  unitDescr: optText(15)
});
export type StockBody = z.infer<typeof stockBody>;

export const stockCreateBody = stockBody.extend({
  stockNum: z
    .number({ required_error: 'stockNum is required', invalid_type_error: 'stockNum must be a number' })
    .int()
    .min(1)
    .max(32767), // SMALLINT
  manuCode: z
    .string({ required_error: 'manuCode is required' })
    .trim()
    .min(1, 'manuCode is required')
    .max(3)
    .transform((v) => v.toUpperCase())
});
export type StockCreateBody = z.infer<typeof stockCreateBody>;

export const labelsQuery = customerListQuery.omit({ page: true, size: true });
export const customerScopeQuery = z.object({ customerNum: z.coerce.number().int().positive().optional() });
export const stockReportQuery = z.object({
  stockNum: z.coerce.number().int().positive().optional(),
  manuCode: filter,
  description: filter
});
