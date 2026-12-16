import { sql } from '@vercel/postgres';

export interface NewsletterSubscription {
  email: string;
  token: string;
  confirmed: boolean;
  createdAt: string;
}

export async function initNewsletterTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
      email TEXT PRIMARY KEY,
      token TEXT NOT NULL,
      confirmed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
}

export async function saveSubscription(email: string, token: string): Promise<void> {
  await initNewsletterTable();
  await sql`
    INSERT INTO newsletter_subscriptions (email, token, confirmed)
    VALUES (${email}, ${token}, FALSE)
    ON CONFLICT (email) DO UPDATE SET
      token = EXCLUDED.token,
      confirmed = FALSE,
      created_at = NOW()
  `;
}

export async function confirmSubscription(token: string): Promise<boolean> {
  await initNewsletterTable();
  const result = await sql`
    UPDATE newsletter_subscriptions
    SET confirmed = TRUE
    WHERE token = ${token} AND confirmed = FALSE
    RETURNING email
  `;
  return (result.rowCount ?? 0) > 0;
}

export async function isSubscribed(email: string): Promise<boolean> {
  await initNewsletterTable();
  const result = await sql`
    SELECT confirmed FROM newsletter_subscriptions WHERE email = ${email}
  `;
  return result.rows.length > 0 && result.rows[0].confirmed === true;
}
