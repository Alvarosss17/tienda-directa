import type { CartItem } from './cart-calc';
import { sql } from '@vercel/postgres';

export interface Order {
  ordenId: string;
  fecha: string;
  items: CartItem[];
  cliente: {
    nombre: string;
    email: string;
    telefono: string;
    region: string;
    direccion: string;
    comentarios?: string;
    marketing?: boolean;
  };
  pago: 'webpay' | 'mach' | 'transferencia';
  subtotal: number;
  shipping: number;
  total: number;
  estado: 'pendiente' | 'pagado' | 'enviado' | 'entregado' | 'cancelado';
  token?: string;
  tokenWs?: string;
  idempotencyKey?: string;
}

export async function initTable() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        orden_id TEXT PRIMARY KEY,
        fecha TEXT NOT NULL,
        items JSONB NOT NULL,
        cliente JSONB NOT NULL,
        pago TEXT NOT NULL,
        subtotal INTEGER NOT NULL,
        shipping INTEGER NOT NULL,
        total INTEGER NOT NULL,
        estado TEXT DEFAULT 'pendiente',
        token TEXT,
        token_ws TEXT,
        idempotency_key TEXT UNIQUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;

    // Check if estado column exists before adding (more reliable than catching error)
    const checkEstado = await sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'orders' AND column_name = 'estado'
    `;

    if (checkEstado.rows.length === 0) {
      console.log('Adding estado column...');
      await sql`ALTER TABLE orders ADD COLUMN estado TEXT DEFAULT 'pendiente'`;
      console.log('Added estado column successfully');
    } else {
      console.log('Estado column already exists, skipping');
    }

    // Check if idempotency_key column exists
    const checkIdempotency = await sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'orders' AND column_name = 'idempotency_key'
    `;

    if (checkIdempotency.rows.length === 0) {
      console.log('Adding idempotency_key column...');
      await sql`ALTER TABLE orders ADD COLUMN idempotency_key TEXT UNIQUE`;
      console.log('Added idempotency_key column successfully');
    } else {
      console.log('Idempotency_key column already exists, skipping');
    }
  } catch (e) {
    console.error('Orders table init error:', e);
  }
}

let initPromise: Promise<void> | null = null;

export function ensureTableInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = initTable();
  }
  return initPromise;
}

function rowToOrder(row: any): Order {
  return {
    ordenId: row.orden_id,
    fecha: row.fecha,
    items: row.items,
    cliente: row.cliente,
    pago: row.pago,
    subtotal: row.subtotal,
    shipping: row.shipping,
    total: row.total,
    estado: row.estado,
    token: row.token,
    tokenWs: row.token_ws,
    idempotencyKey: row.idempotency_key,
  };
}

export async function saveOrder(order: Order): Promise<void> {
  await ensureTableInitialized();
  await sql`
    INSERT INTO orders (orden_id, fecha, items, cliente, pago, subtotal, shipping, total, estado, token, token_ws, idempotency_key)
    VALUES (${order.ordenId}, ${order.fecha}, ${JSON.stringify(order.items)}::jsonb, ${JSON.stringify(order.cliente)}::jsonb, ${order.pago}, ${order.subtotal}, ${order.shipping}, ${order.total}, ${order.estado}, ${order.token ?? null}, ${order.tokenWs ?? null}, ${order.idempotencyKey ?? null})
    ON CONFLICT (orden_id) DO UPDATE SET
      fecha = EXCLUDED.fecha,
      items = EXCLUDED.items,
      cliente = EXCLUDED.cliente,
      pago = EXCLUDED.pago,
      subtotal = EXCLUDED.subtotal,
      shipping = EXCLUDED.shipping,
      total = EXCLUDED.total,
      estado = EXCLUDED.estado,
      token = EXCLUDED.token,
      token_ws = EXCLUDED.token_ws,
      idempotency_key = EXCLUDED.idempotency_key
  `;
}

export async function getOrder(ordenId: string): Promise<Order | null> {
  await ensureTableInitialized();
  const result = await sql`SELECT * FROM orders WHERE orden_id = ${ordenId}`;
  return result.rows[0] ? rowToOrder(result.rows[0]) : null;
}

export async function getOrdersByEmail(email: string): Promise<Order[]> {
  await ensureTableInitialized();
  const result = await sql`SELECT * FROM orders WHERE cliente->>'email' = ${email} ORDER BY created_at DESC`;
  return result.rows.map(rowToOrder);
}

export async function getOrderByIdempotencyKey(idempotencyKey: string): Promise<Order | null> {
  await ensureTableInitialized();
  const result = await sql`SELECT * FROM orders WHERE idempotency_key = ${idempotencyKey}`;
  return result.rows[0] ? rowToOrder(result.rows[0]) : null;
}

const VALID_ESTADOS = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];

export async function updateOrderStatus(ordenId: string, estado: Order['estado']): Promise<void> {
  if (!VALID_ESTADOS.includes(estado)) {
    throw new Error(`Invalid estado: ${estado}`);
  }
  await ensureTableInitialized();
  await sql`UPDATE orders SET estado = ${estado} WHERE orden_id = ${ordenId}`;
}

export async function updateOrderPayment(ordenId: string, token: string, tokenWs?: string): Promise<void> {
  await ensureTableInitialized();
  await sql`
    UPDATE orders
    SET estado = 'pagado', token = ${token}, token_ws = ${tokenWs ?? null}
    WHERE orden_id = ${ordenId}
  `;
}