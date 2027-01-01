// Card images are stored as files in a GitHub repository (GitHub REST API).
// The repo, branch and token come from Worker variables and secrets.
// Docs: https://docs.github.com/en/rest/repos/contents
import type { Env } from './env'

const API = 'https://api.github.com'

export const githubConfigured = (env: Env) => Boolean(env.GITHUB_TOKEN && env.GITHUB_REPO)

const branch = (env: Env) => env.GITHUB_BRANCH || 'main'

function headers(env: Env, accept = 'application/vnd.github+json'): Record<string, string> {
  return {
    Accept: accept,
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'lingoloop',
  }
}

// Each path segment is URL-encoded. Keys are `cards/<cardId>/<uuid>.<ext>`.
const contentsUrl = (env: Env, key: string) =>
  `${API}/repos/${env.GITHUB_REPO}/contents/${key.split('/').map(encodeURIComponent).join('/')}`

export class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function fail(response: Response): Promise<never> {
  let message = `GitHub answered ${response.status}.`
  try {
    const body = (await response.json()) as { message?: string }
    if (body.message) message = body.message
  } catch {
    /* no JSON body */
  }
  if (response.status === 401) message = 'GitHub refused the token. Check GITHUB_TOKEN.'
  if (response.status === 403) message = 'GitHub refused the request. Check the token has Contents read and write access.'
  if (response.status === 404) message = 'GitHub could not find the repo or branch. Check GITHUB_REPO, GITHUB_BRANCH and that the repo has at least one commit.'
  throw new GitHubError(response.status, message)
}

function base64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const TYPE: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

/** Key for a new card image. Card IDs are UUIDs, so keys never collide or leak the user id. */
export const imageKey = (cardId: string, contentType: string) => `cards/${cardId}/${crypto.randomUUID()}.${EXT[contentType] ?? 'jpg'}`

export async function putImage(env: Env, key: string, bytes: Uint8Array): Promise<void> {
  const response = await fetch(contentsUrl(env, key), {
    method: 'PUT',
    headers: headers(env),
    body: JSON.stringify({
      message: `Add card image ${key}`,
      content: base64(bytes),
      branch: branch(env),
    }),
  })
  if (!response.ok) await fail(response)
}

export async function deleteImage(env: Env, key: string): Promise<void> {
  const url = `${contentsUrl(env, key)}?ref=${encodeURIComponent(branch(env))}`
  const current = await fetch(url, { headers: headers(env) })
  if (current.status === 404) return
  if (!current.ok) await fail(current)
  const meta = (await current.json()) as { sha?: string }
  if (!meta.sha) return
  const response = await fetch(contentsUrl(env, key), {
    method: 'DELETE',
    headers: headers(env),
    body: JSON.stringify({ message: `Remove card image ${key}`, sha: meta.sha, branch: branch(env) }),
  })
  if (!response.ok && response.status !== 404) await fail(response)
}

export async function getImage(env: Env, key: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  const url = `${contentsUrl(env, key)}?ref=${encodeURIComponent(branch(env))}`
  const response = await fetch(url, { headers: headers(env, 'application/vnd.github.raw+json') })
  if (response.status === 404) return null
  if (!response.ok) await fail(response)
  const ext = key.split('.').pop()?.toLowerCase() ?? 'jpg'
  return { bytes: await response.arrayBuffer(), contentType: TYPE[ext] ?? 'image/jpeg' }
}
