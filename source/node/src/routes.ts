import { Router } from 'express';
import { parse } from './middleware';
import {
  customerBody,
  customerListQuery,
  customerScopeQuery,
  idParam,
  labelsQuery,
  orderBody,
  orderListQuery,
  orderPatch,
  stockBody,
  stockCreateBody,
  stockListQuery,
  stockParams,
  stockReportQuery
} from './schemas';
import * as customers from './services/customer.service';
import * as orders from './services/order.service';
import * as reports from './services/report.service';
import * as stock from './services/stock.service';

type Handler = (req: any, res: any) => Promise<void>;
const wrap = (fn: Handler) => (req: any, res: any, next: any) => fn(req, res).catch(next);

export const api = Router();

// ---- Clientes (d4_cust.4gl / custform.per) ----
api.get('/customers', wrap(async (req, res) => {
  const q = parse(customerListQuery, req.query);
  res.json(await customers.listCustomers(q, q.page, q.size));
}));

api.post('/customers', wrap(async (req, res) => {
  const created = await customers.createCustomer(parse(customerBody, req.body));
  res.status(201).location(`/api/customers/${created.customerNum}`).json(created);
}));

api.get('/customers/:id', wrap(async (req, res) => {
  res.json(await customers.getCustomer(parse(idParam, req.params).id));
}));

api.put('/customers/:id', wrap(async (req, res) => {
  const { id } = parse(idParam, req.params);
  res.json(await customers.updateCustomer(id, parse(customerBody, req.body)));
}));

api.delete('/customers/:id', wrap(async (req, res) => {
  await customers.deleteCustomer(parse(idParam, req.params).id);
  res.status(204).end();
}));

// ---- Pedidos (d4_orders.4gl / orderform.per) ----
api.get('/orders', wrap(async (req, res) => {
  const q = parse(orderListQuery, req.query);
  res.json(await orders.listOrders(q, q.page, q.size));
}));

api.post('/orders', wrap(async (req, res) => {
  const created = await orders.createOrder(parse(orderBody, req.body));
  res.status(201).location(`/api/orders/${created.orderNum}`).json(created);
}));

api.get('/orders/:id/invoice', wrap(async (req, res) => {
  res.json(await orders.getInvoice(parse(idParam, req.params).id));
}));

api.get('/orders/:id', wrap(async (req, res) => {
  res.json(await orders.getOrder(parse(idParam, req.params).id));
}));

// Update-order / Delete-order: eram stubs no 4GL (d4_orders.4gl:144-154)
api.patch('/orders/:id', wrap(async (req, res) => {
  const { id } = parse(idParam, req.params);
  res.json(await orders.updateOrder(id, parse(orderPatch, req.body)));
}));

api.delete('/orders/:id', wrap(async (req, res) => {
  await orders.deleteOrder(parse(idParam, req.params).id);
  res.status(204).end();
}));

// ---- Consultas auxiliares ----
api.get('/states', wrap(async (_req, res) => {
  res.json(await stock.listStates());
}));

api.get('/stock', wrap(async (req, res) => {
  const q = parse(stockListQuery, req.query);
  res.json(await stock.listStock(q, q.page, q.size));
}));

api.get('/stock/:stockNum/:manuCode', wrap(async (req, res) => {
  const p = parse(stockParams, req.params);
  res.json(await stock.getStockItem(p.stockNum, p.manuCode));
}));

// ---- Estoque: Add/Update/Delete-stock eram stubs no 4GL (d4_stock.4gl) ----
api.post('/stock', wrap(async (req, res) => {
  const created = await stock.createStock(parse(stockCreateBody, req.body));
  res.status(201).location(`/api/stock/${created.stockNum}/${created.manuCode}`).json(created);
}));

api.put('/stock/:stockNum/:manuCode', wrap(async (req, res) => {
  const p = parse(stockParams, req.params);
  res.json(await stock.updateStock(p.stockNum, p.manuCode, parse(stockBody, req.body)));
}));

api.delete('/stock/:stockNum/:manuCode', wrap(async (req, res) => {
  const p = parse(stockParams, req.params);
  await stock.deleteStock(p.stockNum, p.manuCode);
  res.status(204).end();
}));

api.get('/manufacturers', wrap(async (_req, res) => {
  res.json(await stock.listManufacturers());
}));

// ---- Relatorios (d4_report.4gl) ----
api.get('/reports/labels', wrap(async (req, res) => {
  res.json(await reports.labelsReport(parse(labelsQuery, req.query)));
}));

api.get('/reports/accounts-receivable', wrap(async (req, res) => {
  res.json(await reports.arReport(parse(customerScopeQuery, req.query)));
}));

api.get('/reports/backlog', wrap(async (req, res) => {
  res.json(await reports.backlogReport(parse(customerScopeQuery, req.query)));
}));

api.get('/reports/stock-list', wrap(async (req, res) => {
  res.json(await reports.stockListReport(parse(stockReportQuery, req.query)));
}));
