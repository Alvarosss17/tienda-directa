// Transbank Webpay Plus Integration
// https://www.transbankdevelopers.cl/documentacion/como_empezar#webpay-plus

export interface WebpayTransaction {
  token: string;
  amount: number;
  buyOrder: string;
  sessionId: string;
  returnUrl: string;
  finalUrl: string;
}

export interface WebpayCommitResponse {
  vci: string;
  amount: number;
  status: 'AUTHORIZED' | 'FAILED' | 'NULLIFIED' | 'PARTIALLY_NULLIFIED' | 'CAPTURED';
  buyOrder: string;
  sessionId: string;
  cardDetail: { cardNumber: string };
  accountingDate: string;
  transactionDate: string;
  authorizationCode: string;
  paymentTypeCode: string;
  responseCode: number;
  installmentsNumber: number;
}

export interface WebpayInitRequest {
  amount: number;
  buyOrder: string;
  sessionId: string;
  returnUrl: string;
  finalUrl: string;
}

export interface WebpayInitResponse {
  token: string;
  url: string;
}

const WEBPAY_ENV = import.meta.env.WEBPAY_ENV;
const WEBPAY_COMMERCE_CODE = import.meta.env.WEBPAY_COMMERCE_CODE;
const WEBPAY_API_KEY = import.meta.env.WEBPAY_API_KEY;

const BASE_URL = WEBPAY_ENV === 'production'
  ? 'https://webpay3g.transbank.cl'
  : 'https://webpay3gint.transbank.cl';

const RS_BASE_URL = WEBPAY_ENV === 'production'
  ? 'https://webpay3g.transbank.cl/rswebpaytransaction/api/webpay/v1.2/transactions'
  : 'https://webpay3gint.transbank.cl/rswebpaytransaction/api/webpay/v1.2/transactions';

function requireCredentials() {
  if (!WEBPAY_COMMERCE_CODE || !WEBPAY_API_KEY) {
    throw new Error('Missing WEBPAY_COMMERCE_CODE or WEBPAY_API_KEY environment variables');
  }
}

function getHeaders() {
  requireCredentials();
  return {
    'Content-Type': 'application/json',
    'Tbk-Api-Key-Id': WEBPAY_COMMERCE_CODE!,
    'Tbk-Api-Key-Secret': WEBPAY_API_KEY!,
  };
}

export async function initWebpayTransaction(params: WebpayInitRequest): Promise<WebpayInitResponse> {
  const url = `${RS_BASE_URL}`;
  const body = {
    buy_order: params.buyOrder,
    session_id: params.sessionId,
    amount: params.amount,
    return_url: params.returnUrl,
    final_url: params.finalUrl,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`Webpay init failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  const data = await res.json();
  return { token: data.token, url: data.url };
}

export async function commitWebpayTransaction(token: string): Promise<WebpayCommitResponse> {
  const url = `${RS_BASE_URL}/${token}`;

  const res = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`Webpay commit failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export async function refundWebpayTransaction(token: string, amount: number): Promise<any> {
  const url = `${RS_BASE_URL}/${token}/refunds`;
  const body = { amount };

  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`Webpay refund failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export async function captureWebpayTransaction(token: string, amount: number, buyOrder: string): Promise<any> {
  const url = `${RS_BASE_URL}/${token}/capture`;
  const body = {
    amount,
    buy_order: buyOrder,
  };

  const res = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`Webpay capture failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export async function nullifyWebpayTransaction(token: string, amount: number): Promise<any> {
  const url = `${RS_BASE_URL}/${token}/nullify`;
  const body = { amount };

  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(`Webpay nullify failed: ${res.status} - ${error.message || 'Unknown error'}`);
  }

  return res.json();
}

export function getWebpayStatusUrl(token: string): string {
  return `${RS_BASE_URL}/${token}`;
}

export function getWebpayFormUrl(token: string): string {
  return `${BASE_URL}/webpayserver/initTransaction?token_ws=${token}`;
}