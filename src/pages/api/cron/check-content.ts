import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const authHeader = request.headers.get('Authorization');
  const cronSecret = import.meta.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const githubToken = import.meta.env.GITHUB_TOKEN;
  const repoOwner = import.meta.env.GITHUB_REPO_OWNER;
  const repoName = import.meta.env.GITHUB_REPO_NAME;

  if (!githubToken || !repoOwner || !repoName) {
    return new Response('Missing GitHub config', { status: 500 });
  }

  const response = await fetch(
    `https://api.github.com/repos/${repoOwner}/${repoName}/dispatches`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github.everest-preview+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_type: 'content_changed',
        client_payload: { triggered_by: 'vercel_cron', timestamp: new Date().toISOString() },
      }),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    console.error('GitHub dispatch failed:', response.status, text);
    return new Response('Failed to trigger workflow', { status: 500 });
  }

  return new Response('Workflow triggered', { status: 200 });
};