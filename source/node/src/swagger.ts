/** Especificacao OpenAPI 3.0 servida pelo Swagger UI em /swagger. */

const problem = { $ref: '#/components/responses/Problem' };
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const pageParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'size', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }
];
const ok = (description: string, ref: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } }
});
const body = (ref: string) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } }
});
const queryStr = (name: string) => ({ name, in: 'query', schema: { type: 'string' } });

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Informix stores - API modernizada (4GL d4)',
    version: '1.0.0',
    description:
      'API REST sobre o banco stores (DRDA via ibm_db). Erros no formato RFC 9457 (application/problem+json): ' +
      '{ title, status, detail, timestamp } + violations por campo.'
  },
  servers: [{ url: '/api' }],
  tags: [{ name: 'Customers' }, { name: 'Orders' }, { name: 'Stock' }, { name: 'Reports' }, { name: 'Lookups' }],
  paths: {
    '/customers': {
      get: {
        tags: ['Customers'],
        summary: 'Consulta clientes (query-by-example, d4_cust.4gl query_customer), ordenado por lname',
        description: 'Cada filtro e igualdade case-insensitive; * e ? sao curingas. size=1 equivale ao cursor FETCH.',
        parameters: [
          ...pageParams,
          { name: 'customerNum', in: 'query', schema: { type: 'integer' } },
          ...['fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone'].map(queryStr)
        ],
        responses: { '200': ok('Pagina de clientes', 'CustomerPage'), '400': problem }
      },
      post: {
        tags: ['Customers'],
        summary: 'Inclui cliente (RN-07: estado deve existir)',
        requestBody: body('CustomerInput'),
        responses: { '201': ok('Cliente criado', 'Customer'), '400': problem, '422': problem }
      }
    },
    '/customers/{id}': {
      parameters: [idParam],
      get: { tags: ['Customers'], summary: 'Busca cliente', responses: { '200': ok('Cliente', 'Customer'), '404': problem } },
      put: {
        tags: ['Customers'],
        summary: 'Altera cliente (RN-07)',
        requestBody: body('CustomerInput'),
        responses: { '200': ok('Cliente alterado', 'Customer'), '400': problem, '404': problem, '422': problem }
      },
      delete: {
        tags: ['Customers'],
        summary: 'Exclui cliente (RN-06: 409 se tiver pedidos)',
        responses: { '204': { description: 'Excluido' }, '404': problem, '409': problem }
      }
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Lista pedidos (d4_orders.4gl get_order)',
        parameters: [...pageParams, { name: 'customerNum', in: 'query', schema: { type: 'integer' } }],
        responses: { '200': ok('Pagina de pedidos', 'OrderPage'), '400': problem }
      },
      post: {
        tags: ['Orders'],
        summary: 'Inclui pedido com itens (mesma transacao)',
        description:
          'RN-01 cliente inexistente -> 404. RN-04 stockNum/manuCode/quantity obrigatorios -> 400. ' +
          'RN-05 maximo 10 itens -> 422. RN-08 totalPrice = quantity x unitPrice (stock). ' +
          'RN-09 itemNum a partir de 1; itens com quantity 0 ignorados.',
        requestBody: body('OrderInput'),
        responses: { '201': ok('Pedido criado', 'Order'), '400': problem, '404': problem, '422': problem }
      }
    },
    '/orders/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Orders'],
        summary: 'Busca pedido com itens (previewTotal = RN-02)',
        responses: { '200': ok('Pedido', 'Order'), '404': problem }
      },
      patch: {
        tags: ['Orders'],
        summary: 'Update-order: dados de envio/pagamento (era stub no 4GL; regra nova)',
        description: 'Campos ausentes nao mudam; null limpa a coluna. Cliente, data e itens nao sao alterados.',
        requestBody: body('OrderPatch'),
        responses: { '200': ok('Pedido alterado', 'Order'), '400': problem, '404': problem }
      },
      delete: {
        tags: ['Orders'],
        summary: 'Delete-order: remove itens e pedido na mesma transacao (era stub no 4GL; regra nova)',
        responses: { '204': { description: 'Excluido' }, '404': problem }
      }
    },
    '/orders/{id}/invoice': {
      parameters: [idParam],
      get: {
        tags: ['Orders'],
        summary: 'Fatura (RN-03: frete 0.035 e imposto 0.065 sobre o subtotal)',
        responses: { '200': ok('Fatura', 'Invoice'), '404': problem }
      }
    },
    '/states': {
      get: {
        tags: ['Lookups'],
        summary: 'Lista de estados (tabela state)',
        responses: {
          '200': {
            description: 'Estados',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { code: { type: 'string', example: 'CA' }, name: { type: 'string', example: 'California' } }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/stock': {
      get: {
        tags: ['Stock'],
        summary: 'Find-stock: catalogo de estoque com fabricante',
        parameters: [...pageParams, { name: 'stockNum', in: 'query', schema: { type: 'integer' } }, queryStr('description'), queryStr('manuCode')],
        responses: { '200': ok('Pagina de estoque', 'StockPage'), '400': problem }
      },
      post: {
        tags: ['Stock'],
        summary: 'Add-stock (era stub no 4GL; regra nova): fabricante deve existir (422); chave duplicada (409)',
        requestBody: body('StockCreate'),
        responses: { '201': ok('Item criado', 'StockItem'), '400': problem, '409': problem, '422': problem }
      }
    },
    '/manufacturers': {
      get: {
        tags: ['Lookups'],
        summary: 'Fabricantes (tabela manufact)',
        responses: { '200': { description: 'Fabricantes' } }
      }
    },
    '/reports/labels': {
      get: {
        tags: ['Reports'],
        summary: 'Labels (d4_report.4gl print_labels): etiquetas dos clientes filtrados, ordenadas por zipcode',
        parameters: [
          { name: 'customerNum', in: 'query', schema: { type: 'integer' } },
          ...['fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone'].map(queryStr)
        ],
        responses: { '200': { description: 'Etiquetas: [{ customerNum, lines[] }]' }, '400': problem }
      }
    },
    '/reports/accounts-receivable': {
      get: {
        tags: ['Reports'],
        summary: 'Accounts-receivable (d4_report.4gl print_ar): pedidos nao pagos por cliente',
        parameters: [{ name: 'customerNum', in: 'query', schema: { type: 'integer' } }],
        responses: { '200': { description: 'Relatorio' }, '400': problem }
      }
    },
    '/reports/backlog': {
      get: {
        tags: ['Reports'],
        summary: 'Backlog (era stub no 4GL; regra nova): pedidos com backlog = y',
        parameters: [{ name: 'customerNum', in: 'query', schema: { type: 'integer' } }],
        responses: { '200': { description: 'Pedidos em backlog' }, '400': problem }
      }
    },
    '/reports/stock-list': {
      get: {
        tags: ['Reports'],
        summary: 'Stock-list (era stub no 4GL; regra nova): estoque disponivel',
        parameters: [{ name: 'stockNum', in: 'query', schema: { type: 'integer' } }, queryStr('manuCode'), queryStr('description')],
        responses: { '200': ok('Itens de estoque', 'StockItem') , '400': problem }
      }
    },
    '/stock/{stockNum}/{manuCode}': {
      parameters: [
        { name: 'stockNum', in: 'path', required: true, schema: { type: 'integer' } },
        { name: 'manuCode', in: 'path', required: true, schema: { type: 'string', maxLength: 3 } }
      ],
      get: {
        tags: ['Stock'],
        summary: 'Item de estoque pela chave (d4_orders.4gl get_item)',
        responses: { '200': ok('Item de estoque', 'StockItem'), '404': problem }
      },
      put: {
        tags: ['Stock'],
        summary: 'Update-stock (era stub no 4GL; regra nova): a chave nao muda',
        requestBody: body('StockInput'),
        responses: { '200': ok('Item alterado', 'StockItem'), '400': problem, '404': problem }
      },
      delete: {
        tags: ['Stock'],
        summary: 'Delete-stock (era stub no 4GL; regra nova): 409 se usado em itens de pedido',
        responses: { '204': { description: 'Excluido' }, '404': problem, '409': problem }
      }
    }
  },
  components: {
    responses: {
      Problem: {
        description: 'Erro RFC 9457',
        content: { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } }
      }
    },
    schemas: {
      Problem: {
        type: 'object',
        required: ['title', 'status', 'detail', 'timestamp'],
        properties: {
          title: { type: 'string', example: 'Not Found' },
          status: { type: 'integer', example: 404 },
          detail: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
          violations: {
            type: 'array',
            items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } }
          }
        }
      },
      CustomerInput: {
        type: 'object',
        properties: {
          fname: { type: 'string', maxLength: 15 },
          lname: { type: 'string', maxLength: 15 },
          company: { type: 'string', maxLength: 20 },
          address1: { type: 'string', maxLength: 20 },
          address2: { type: 'string', maxLength: 20 },
          city: { type: 'string', maxLength: 15 },
          state: { type: 'string', maxLength: 2, description: 'Convertido para maiusculas; deve existir em /states' },
          zipcode: { type: 'string', maxLength: 5 },
          phone: { type: 'string', maxLength: 18 }
        }
      },
      Customer: {
        allOf: [
          { type: 'object', properties: { customerNum: { type: 'integer' } } },
          { $ref: '#/components/schemas/CustomerInput' }
        ]
      },
      PageMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          size: { type: 'integer' },
          totalElements: { type: 'integer' },
          totalPages: { type: 'integer' }
        }
      },
      CustomerPage: {
        allOf: [
          { $ref: '#/components/schemas/PageMeta' },
          { type: 'object', properties: { content: { type: 'array', items: { $ref: '#/components/schemas/Customer' } } } }
        ]
      },
      OrderItemInput: {
        type: 'object',
        required: ['stockNum', 'manuCode', 'quantity'],
        properties: {
          stockNum: { type: 'integer', example: 1 },
          manuCode: { type: 'string', example: 'HRO' },
          quantity: { type: 'integer', minimum: 0, example: 2 }
        }
      },
      OrderInput: {
        type: 'object',
        required: ['customerNum', 'items'],
        properties: {
          customerNum: { type: 'integer', example: 101 },
          orderDate: { type: 'string', format: 'date', description: 'Padrao: hoje' },
          poNum: { type: 'string', maxLength: 10 },
          shipInstruct: { type: 'string', maxLength: 40 },
          items: { type: 'array', minItems: 1, maxItems: 10, items: { $ref: '#/components/schemas/OrderItemInput' } }
        }
      },
      OrderItem: {
        type: 'object',
        properties: {
          itemNum: { type: 'integer' },
          stockNum: { type: 'integer' },
          manuCode: { type: 'string' },
          description: { type: 'string' },
          quantity: { type: 'integer' },
          unitPrice: { type: 'number' },
          totalPrice: { type: 'number' }
        }
      },
      Order: {
        type: 'object',
        properties: {
          orderNum: { type: 'integer' },
          orderDate: { type: 'string', format: 'date' },
          customerNum: { type: 'integer' },
          poNum: { type: 'string', nullable: true },
          shipInstruct: { type: 'string', nullable: true },
          backlog: { type: 'string', nullable: true },
          shipDate: { type: 'string', format: 'date', nullable: true },
          shipWeight: { type: 'number', nullable: true },
          shipCharge: { type: 'number', nullable: true },
          paidDate: { type: 'string', format: 'date', nullable: true },
          subtotal: { type: 'number' },
          previewTotal: { type: 'number', description: 'RN-02: subtotal x 1.10' },
          items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } }
        }
      },
      OrderPage: {
        allOf: [
          { $ref: '#/components/schemas/PageMeta' },
          { type: 'object', properties: { content: { type: 'array', items: { $ref: '#/components/schemas/Order' } } } }
        ]
      },
      Invoice: {
        type: 'object',
        properties: {
          company: { type: 'object' },
          customer: { $ref: '#/components/schemas/Customer' },
          order: { $ref: '#/components/schemas/Order' },
          items: { type: 'array', items: { type: 'object' } },
          subtotal: { type: 'number' },
          shippingRate: { type: 'number', example: 0.035 },
          shippingCharge: { type: 'number' },
          salesTaxRate: { type: 'number', example: 0.065 },
          salesTax: { type: 'number' },
          total: { type: 'number' }
        }
      },
      OrderPatch: {
        type: 'object',
        properties: {
          shipInstruct: { type: 'string', maxLength: 40, nullable: true },
          backlog: { type: 'string', enum: ['y', 'n'], nullable: true },
          shipDate: { type: 'string', format: 'date', nullable: true },
          shipWeight: { type: 'number', nullable: true },
          shipCharge: { type: 'number', nullable: true },
          paidDate: { type: 'string', format: 'date', nullable: true }
        }
      },
      StockInput: {
        type: 'object',
        required: ['unitPrice'],
        properties: {
          description: { type: 'string', maxLength: 15 },
          unitPrice: { type: 'number', minimum: 0, maximum: 9999.99 },
          unit: { type: 'string', maxLength: 4 },
          unitDescr: { type: 'string', maxLength: 15 }
        }
      },
      StockCreate: {
        allOf: [
          { type: 'object', required: ['stockNum', 'manuCode'], properties: { stockNum: { type: 'integer', minimum: 1 }, manuCode: { type: 'string', maxLength: 3, description: 'Maiusculas; deve existir em /manufacturers' } } },
          { $ref: '#/components/schemas/StockInput' }
        ]
      },
      StockItem: {
        type: 'object',
        properties: {
          stockNum: { type: 'integer' },
          manuCode: { type: 'string' },
          manuName: { type: 'string' },
          description: { type: 'string' },
          unitPrice: { type: 'number' },
          unit: { type: 'string' },
          unitDescr: { type: 'string' }
        }
      },
      StockPage: {
        allOf: [
          { $ref: '#/components/schemas/PageMeta' },
          { type: 'object', properties: { content: { type: 'array', items: { $ref: '#/components/schemas/StockItem' } } } }
        ]
      }
    }
  }
};
