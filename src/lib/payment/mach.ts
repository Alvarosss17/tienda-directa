// MACH (Banco Bci) Integration
// https://developers.mach.cl/

export interface MachInitRequest {
  amount: number;
  orderId: string;
  returnUrl: string;
  finalUrl: string;
  email: string;
  phone: string;
  documentNumber: string; // RUT
}

export interface MachInitResponse {
  token: string;
  url: string;
  orderId: string;
}

export interface MachCommitResponse {
  status: 'AUTHORIZED' | 'REJECTED' | 'PENDING' | 'CANCELLED' | 'ERROR';
  amount: number;
  orderId: string;
  authorizationCode?: string;
  transactionDate?: string;
  responseCode?: number;
  paymentType?: string;
  installmentsNumber?: number;
}

const MACH_ENV = import.meta.env.MACH_ENV;
const MACH_CLIENT_ID = import.meta.env.MACH_CLIENT_ID;
const MACH_CLIENT_SECRET = import.meta.env.MACH_CLIENT_SECRET;
const MACH_MERCHANT_ID = import.meta.env.MACH_MERCHANT_ID;

function requireCredentials() {
  if (!MACH_CLIENT_ID || !MACH_CLIENT_SECRET || !MACH_MERCHANT_ID) {
    throw new Error('Missing MACH_CLIENT_ID, MACH_CLIENT_SECRET, or MACH_MERCHANT_ID environment variables');
  }
}

const BASE_URL = MACH_ENV === 'production'
  ? 'https://api.mach.cl'
  : 'https://api-int.mach.cl';

const AUTH_URL = `${BASE_URL}/oauth/token`;
const INIT_URL = `${BASE_URL}/v1/payments/init`;
const COMMIT_URL = `${BASE_URL}/v1/payments/commit`;
const REFUND_URL = `${BASE_URL}/v1/payments/refund`;

let accessTokenCache: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  requireCredentials();
  if (accessTokenCache && Date.now() < accessTokenCache.expiresAt) {
    return accessTokenCache.token;
  }

  const auth = Buffer.from(`${MACH_CLIENT_ID}:${MACH_CLIENT_SECRET}`).toString('base64');
  const res = await fetch(AUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${auth}`,
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`MACH auth failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  const data = await res.json();
  accessTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return accessTokenCache.token;
}

export async function initMachPayment(params: MachInitRequest): Promise<MachInitResponse> {
  const token = await getAccessToken();

  const body = {
    amount: params.amount,
    order_id: params.orderId,
    return_url: params.returnUrl,
    final_url: params.finalUrl,
    payer: {
      email: params.email,
      phone: params.phone.replace(/\D/g, ''),
      document_number: params.documentNumber.replace(/\D/g, ''),
    },
    merchant_id: MACH_MERCHANT_ID,
  };

  const res = await fetch(INIT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`MACH init failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  const data = await res.json();
  return { token: data.token, url: data.url, orderId: data.order_id };
}

export async function commitMachPayment(token: string): Promise<MachCommitResponse> {
  const authToken = await getAccessToken();

  const res = await fetch(`${COMMIT_URL}/${token}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${authToken}`,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`MACH commit failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export async function refundMachPayment(token: string, amount: number): Promise<any> {
  const authToken = await getAccessToken();

  const res = await fetch(REFUND_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
    },
    body: JSON.stringify({ token, amount }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`MACH refund failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export function getMachPaymentUrl(token: string): string {
  return `${BASE_URL}/v1/payments/pay?token=${token}`;
}