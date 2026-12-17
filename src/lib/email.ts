import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { CartItem } from './cart-calc';

const SMTP_HOST = import.meta.env.SMTP_HOST || process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(import.meta.env.SMTP_PORT || process.env.SMTP_PORT || '587');
const SMTP_USER = import.meta.env.SMTP_USER || process.env.SMTP_USER;
const SMTP_PASS = import.meta.env.SMTP_PASS || process.env.SMTP_PASS;
const EMAIL_FROM = import.meta.env.EMAIL_FROM || process.env.EMAIL_FROM || 'Tienda3D <noreply@tienda3d.cl>';
const EMAIL_BCC = import.meta.env.EMAIL_BCC || process.env.EMAIL_BCC || '';

let transporter: Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    if (!SMTP_USER || !SMTP_PASS) {
      console.warn('Email not configured: missing SMTP credentials (will skip sending)');
      return null;
    }
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return transporter;
}

function formatPrice(price: number): string {
  return '$' + price.toLocaleString('es-CL');
}

export async function sendOrderConfirmationEmail(params: {
  ordenId: string;
  email: string;
  nombre: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  pago: 'webpay' | 'mach' | 'transferencia';
}): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    console.warn('Email not configured: missing SMTP credentials');
    return false;
  }

  const itemsHtml = params.items.map(item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${item.nombre}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.cantidad}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatPrice(item.precio)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatPrice(item.precio * item.cantidad)}</td>
    </tr>
  `).join('');

  const pagoLabel = {
    webpay: 'Webpay Plus (Tarjeta débito/crédito)',
    mach: 'MACH',
    transferencia: 'Transferencia bancaria',
  }[params.pago];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #111827; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #111827; color: white; padding: 32px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="margin: 0; font-size: 28px; font-weight: 600;">¡Pedido confirmado!</h1>
        <p style="margin: 8px 0 0; color: #9ca3af;">Tu orden <strong>${params.ordenId}</strong> ha sido registrada</p>
      </div>
      <div style="background: #f9fafb; padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <p>Hola <strong>${params.nombre}</strong>,</p>
        <p>Gracias por tu compra en Tienda3D. Aquí tienes el resumen de tu pedido:</p>

        <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; margin: 24px 0;">
          <thead>
            <tr style="background: #111827; color: white;">
              <th style="padding: 12px; text-align: left;">Producto</th>
              <th style="padding: 12px; text-align: center;">Cant.</th>
              <th style="padding: 12px; text-align: right;">Precio</th>
              <th style="padding: 12px; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <div style="background: white; padding: 20px; border-radius: 8px; border: 1px solid #e5e7eb;">
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
            <span>Subtotal</span>
            <span>${formatPrice(params.subtotal)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
            <span>Envío</span>
            <span>${params.shipping === 0 ? 'Gratis' : formatPrice(params.shipping)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 12px 0; font-size: 18px; font-weight: 600;">
            <span>Total</span>
            <span>${formatPrice(params.total)}</span>
          </div>
        </div>

        <p style="margin-top: 24px;"><strong>Método de pago:</strong> ${pagoLabel}</p>
        ${params.pago === 'transferencia' ? `
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin-top: 16px;">
            <h3 style="margin: 0 0 12px; color: #1e40af;">Datos para transferencia</h3>
            <p style="margin: 0 0 8px; font-size: 14px;"><strong>Banco:</strong> {import.meta.env.BANK_NAME}</p>
            <p style="margin: 0 0 8px; font-size: 14px;"><strong>Cuenta:</strong> {import.meta.env.BANK_ACCOUNT_TYPE} {import.meta.env.BANK_ACCOUNT_NUMBER}</p>
            <p style="margin: 0 0 8px; font-size: 14px;"><strong>RUT:</strong> {import.meta.env.BANK_RUT}</p>
            <p style="margin: 0 0 8px; font-size: 14px;"><strong>Titular:</strong> {import.meta.env.BANK_HOLDER}</p>
            <p style="margin: 0; font-size: 14px;"><strong>Referencia:</strong> ${params.ordenId} (incluir en asunto)</p>
            <p style="margin: 12px 0 0; font-size: 12px; color: #1e40af;">Tu pedido se reserva por 24 horas.</p>
          </div>
        ` : ''}

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
        <p style="font-size: 14px; color: #6b7280;">Envío gratis desde $30.000 · Entrega 24 h en Chile continental · Garantía 14 días</p>
        <p style="font-size: 14px; color: #6b7280;">Si tienes dudas, responde a este email o escríbenos a <a href="mailto:soporte@tienda3d.cl" style="color: #2563eb;">soporte@tienda3d.cl</a></p>
      </div>
    </body>
    </html>
  `;

  try {
    await tx.sendMail({
      from: EMAIL_FROM,
      to: params.email,
      bcc: EMAIL_BCC || undefined,
      subject: `Confirmación de pedido ${params.ordenId} · Tienda3D`,
      html,
    });
    console.log('Order confirmation email sent to', params.email);
    return true;
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    return false;
  }
}

export async function sendContactNotificationEmail(params: {
  nombre: string;
  email: string;
  asunto: string;
  mensaje: string;
}): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    console.warn('Email not configured: missing SMTP credentials');
    return false;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #111827; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #111827; color: white; padding: 24px; text-align: center; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0;">Nuevo mensaje de contacto</h2>
      </div>
      <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <p><strong>Nombre:</strong> ${params.nombre}</p>
        <p><strong>Email:</strong> ${params.email}</p>
        <p><strong>Asunto:</strong> ${params.asunto}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 16px 0;">
        <p>${params.mensaje.replace(/\n/g, '<br>')}</p>
      </div>
    </body>
    </html>
  `;

  try {
    await tx.sendMail({
      from: EMAIL_FROM,
      to: EMAIL_BCC || EMAIL_FROM,
      subject: `Contacto: ${params.asunto} · Tienda3D`,
      html,
    });
    console.log('Contact notification email sent');
    return true;
  } catch (error) {
    console.error('Failed to send contact notification email:', error);
    return false;
  }
}

export async function sendNewsletterConfirmationEmail(params: { email: string; token: string }): Promise<boolean> {
  const tx = getTransporter();
  if (!tx) {
    console.warn('Email not configured: missing SMTP credentials');
    return false;
  }

  const BASE_URL = import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321';
  const confirmUrl = `${BASE_URL}/api/newsletter?token=${encodeURIComponent(params.token)}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #111827; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #111827; color: white; padding: 32px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">¡Gracias por suscribirte!</h1>
      </div>
      <div style="background: #f9fafb; padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <p>Te has suscrito al newsletter de Tienda3D. Confirma tu correo para activar la suscripción.</p>
        <p style="margin: 24px 0;">
          <a href="${confirmUrl}" style="background: #111827; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">Confirmar suscripción</a>
        </p>
        <p style="font-size: 14px; color: #6b7280;">Si no solicitaste esto, ignora este mensaje.</p>
      </div>
    </body>
    </html>
  `;

  try {
    await tx.sendMail({
      from: EMAIL_FROM,
      to: params.email,
      subject: 'Confirma tu suscripción al newsletter de Tienda3D',
      html,
    });
    console.log('Newsletter confirmation email sent to', params.email);
    return true;
  } catch (error) {
    console.error('Failed to send newsletter confirmation email:', error);
    return false;
  }
}