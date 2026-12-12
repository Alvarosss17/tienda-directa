import type { CartItem } from './cart-calc';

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
}

const ORDERS_FILE = 'data/orders.json';

async function readOrders(): Promise<Order[]> {
  try {
    const fs = await import('node:fs/promises');
    const content = await fs.readFile(ORDERS_FILE, 'utf-8');
    return JSON.parse(content);
  } catch {
    return [];
  }
}

async function writeOrders(orders: Order[]): Promise<void> {
  const fs = await import('node:fs/promises');
  await fs.mkdir('data', { recursive: true });
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

export async function saveOrder(order: Order): Promise<void> {
  const orders = await readOrders();
  orders.unshift(order);
  await writeOrders(orders);
}

export async function getOrder(ordenId: string): Promise<Order | null> {
  const orders = await readOrders();
  return orders.find(o => o.ordenId === ordenId) || null;
}

export async function getOrdersByEmail(email: string): Promise<Order[]> {
  const orders = await readOrders();
  return orders.filter(o => o.cliente.email === email);
}

export async function updateOrderStatus(ordenId: string, estado: Order['estado']): Promise<void> {
  const orders = await readOrders();
  const idx = orders.findIndex(o => o.ordenId === ordenId);
  if (idx >= 0) {
    orders[idx].estado = estado;
    await writeOrders(orders);
  }
}

export async function updateOrderPayment(ordenId: string, token: string, tokenWs?: string): Promise<void> {
  const orders = await readOrders();
  const idx = orders.findIndex(o => o.ordenId === ordenId);
  if (idx >= 0) {
    orders[idx].token = token;
    if (tokenWs) orders[idx].tokenWs = tokenWs;
    orders[idx].estado = 'pagado';
    await writeOrders(orders);
  }
}