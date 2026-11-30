export interface Env {
  DB: D1Database
  BUCKET: R2Bucket
  ASSETS: Fetcher
  SUPER_ADMIN_EMAIL?: string
  ADMIN_PASSWORD?: string
  ADMIN_JWT_SECRET?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
}

async function requireShopSession(
  request: Request,
  url: URL,
  secret: string
): Promise<{ email: string; name: string; picture?: string; role: string } | null> {
  const authHeader = request.headers.get('Authorization') || ''
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim()
  const queryToken = url.searchParams.get('token') || ''
  const token = bearer || queryToken
  if (!token) return null

  const payload = await verifyJwt(token, secret)
  if (!payload || !payload.email) return null
  return {
    email: String(payload.email).toLowerCase(),
    name: String(payload.name || ''),
    picture: payload.picture ? String(payload.picture) : undefined,
    role: String(payload.role || 'shop_owner'),
  }
}

async function canAccessShop(
  env: Env,
  shopId: string,
  userEmail: string,
  superAdminEmail: string
): Promise<boolean> {
  if (userEmail.toLowerCase() === superAdminEmail.toLowerCase()) return true
  const shop = await env.DB.prepare(`SELECT owner_email FROM shops WHERE shop_id = ?`)
    .bind(shopId.toLowerCase())
    .first<{ owner_email?: string }>()
  if (!shop) return false
  return (shop.owner_email || '').trim().toLowerCase() === userEmail.toLowerCase()
}

// Default fallback secret for signing tokens (override via `wrangler secret put ADMIN_JWT_SECRET`)
const DEFAULT_JWT_SECRET = 'auraprint_super_secret_jwt_key_2026_suryasaya'
const DEFAULT_ADMIN_EMAIL = 'suryasaya096@gmail.com'
// Default admin password if not configured in secrets (user can change anytime)
const DEFAULT_ADMIN_PASS = 'AuraPrint@2026!'

function corsHeaders(origin: string | null = '*'): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  }
}

function jsonResponse(data: unknown, status = 200, origin: string | null = '*'): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
    },
  })
}

// UTF-8 safe Base64URL encoder/decoder
function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlEncode(str: string): string {
  return base64UrlEncodeBytes(new TextEncoder().encode(str))
}

function base64UrlDecodeBytes(str: string): Uint8Array<ArrayBuffer> {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  const binary = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function base64UrlDecode(str: string): string {
  return new TextDecoder().decode(base64UrlDecodeBytes(str))
}

// Cryptographic token signing using HMAC-SHA256 via Web Crypto
async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const enc = new TextEncoder()
  const header = { alg: 'HS256', typ: 'JWT' }
  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(payload))
  const data = `${encodedHeader}.${encodedPayload}`

  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(data))
  const encodedSignature = base64UrlEncodeBytes(new Uint8Array(signature))
  return `${data}.${encodedSignature}`
}

async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [headerB64, payloadB64, signatureB64] = parts
    const data = `${headerB64}.${payloadB64}`

    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )

    const sigBytes = base64UrlDecodeBytes(signatureB64)
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(data))
    if (!valid) return null

    const payload = JSON.parse(base64UrlDecode(payloadB64))
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null // expired
    }
    return payload
  } catch {
    return null
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin') || '*'

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin),
      })
    }

    // Only handle /api/* requests; all others are served by static assets
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request)
    }

    const secret = env.ADMIN_JWT_SECRET || DEFAULT_JWT_SECRET
    const superAdminEmail = (env.SUPER_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase()

    try {
      // -------------------------------------------------------------
      // 1. HEALTH CHECK & GOOGLE OAUTH FLOW
      // -------------------------------------------------------------
      if (url.pathname === '/api/health') {
        return jsonResponse({ status: 'ok', service: 'AuraPrint Cloudflare API', time: new Date().toISOString() })
      }

      if (url.pathname === '/api/auth/google/start' && request.method === 'GET') {
        if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
          return new Response(
            `<!DOCTYPE html><html><body style="font-family:system-ui;background:#222831;color:#EFE8DD;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="max-width:460px;background:#303841;padding:28px;border-radius:16px;border:1px solid #FF5722;"><h2 style="margin:0 0 10px;color:#FF5722;">Google OAuth Not Configured</h2><p style="font-size:14px;line-height:1.5;color:#EFE8DDcc;">Set <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> via Wrangler secrets to enable Google Sign-In.</p><p style="font-size:12px;color:#76ABAE;">Redirect URI: ${url.origin}/api/auth/google/callback</p></div></body></html>`,
            { status: 500, headers: { 'Content-Type': 'text/html' } }
          )
        }

        const requestedRedirect = url.searchParams.get('redirect_to') || `${url.origin}/shop-panel`
        const isSafeRedirect =
          requestedRedirect.startsWith(url.origin) ||
          requestedRedirect.startsWith('https://auraprint.app') ||
          requestedRedirect.startsWith('https://www.auraprint.app') ||
          requestedRedirect.startsWith('http://127.0.0.1:') ||
          requestedRedirect.startsWith('http://localhost:')
        const finalRedirect = isSafeRedirect ? requestedRedirect : `${url.origin}/shop-panel`

        const stateToken = await signJwt(
          { redirect_to: finalRedirect, exp: Math.floor(Date.now() / 1000) + 600 },
          secret
        )

        const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
        googleUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID)
        googleUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/google/callback`)
        googleUrl.searchParams.set('response_type', 'code')
        googleUrl.searchParams.set('scope', 'openid email profile')
        googleUrl.searchParams.set('prompt', 'select_account')
        googleUrl.searchParams.set('state', stateToken)

        return Response.redirect(googleUrl.toString(), 302)
      }

      if (url.pathname === '/api/auth/google/callback' && request.method === 'GET') {
        const code = url.searchParams.get('code')
        const stateStr = url.searchParams.get('state') || ''
        const errParam = url.searchParams.get('error')

        const statePayload = await verifyJwt(stateStr, secret)
        const redirectTo = String(statePayload?.redirect_to || `${url.origin}/shop-panel`)
        const sep = redirectTo.includes('?') ? '&' : '?'

        if (errParam || !code) {
          return Response.redirect(`${redirectTo}${sep}auth_error=${encodeURIComponent(errParam || 'Cancelled')}`, 302)
        }

        if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
          return Response.redirect(`${redirectTo}${sep}auth_error=oauth_not_configured`, 302)
        }

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: env.GOOGLE_CLIENT_ID,
            client_secret: env.GOOGLE_CLIENT_SECRET,
            redirect_uri: `${url.origin}/api/auth/google/callback`,
            grant_type: 'authorization_code',
          }),
        })

        const tokenData = (await tokenRes.json()) as { access_token?: string; error_description?: string }
        if (!tokenRes.ok || !tokenData.access_token) {
          return Response.redirect(
            `${redirectTo}${sep}auth_error=${encodeURIComponent(tokenData.error_description || 'Token exchange failed')}`,
            302
          )
        }

        const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        })
        const userInfo = (await userRes.json()) as { id?: string; email?: string; name?: string; picture?: string }
        if (!userInfo.email) {
          return Response.redirect(`${redirectTo}${sep}auth_error=missing_email`, 302)
        }

        const email = userInfo.email.toLowerCase()
        const authJwt = await signJwt(
          {
            sub: userInfo.id || email,
            email,
            name: userInfo.name || email.split('@')[0],
            picture: userInfo.picture || '',
            role: email === superAdminEmail ? 'super_admin' : 'shop_owner',
            exp: Math.floor(Date.now() / 1000) + 86400 * 7,
          },
          secret
        )

        return Response.redirect(`${redirectTo}${sep}auth_token=${encodeURIComponent(authJwt)}`, 302)
      }

      if (url.pathname === '/api/auth/me' && request.method === 'GET') {
        const session = await requireShopSession(request, url, secret)
        if (!session) {
          return jsonResponse({ ok: false, error: 'Unauthorized: Google Sign-In required' }, 401, origin)
        }
        const shop = await env.DB.prepare(
          `SELECT shop_id, shop_name, owner_name, owner_email, status, last_active_at, created_at
           FROM shops
           WHERE LOWER(owner_email) = ?
           ORDER BY created_at DESC
           LIMIT 1`
        )
          .bind(session.email)
          .first()

        return jsonResponse({ ok: true, user: session, shop: shop || null }, 200, origin)
      }

      // -------------------------------------------------------------
      // 2. SHOP MANAGEMENT & HEARTBEAT (AUTHENTICATED BY GOOGLE OAUTH)
      // -------------------------------------------------------------
      if (url.pathname === '/api/shops/register-or-update' && request.method === 'POST') {
        const session = await requireShopSession(request, url, secret)
        if (!session) {
          return jsonResponse({ error: 'Unauthorized: Google Sign-In required' }, 401, origin)
        }

        const body = (await request.json()) as {
          shop_id: string
          shop_name: string
          owner_name?: string
          device_id?: string
        }

        const shopId = (body.shop_id || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
        const shopName = (body.shop_name || '').trim()
        if (!shopId || !shopName) {
          return jsonResponse({ error: 'shop_id and shop_name are required' }, 400, origin)
        }

        // Prevent hijacking another user's shop_id
        const existing = await env.DB.prepare(`SELECT owner_email FROM shops WHERE shop_id = ?`)
          .bind(shopId)
          .first<{ owner_email?: string }>()
        if (
          existing &&
          existing.owner_email &&
          existing.owner_email.toLowerCase() !== session.email &&
          session.email !== superAdminEmail
        ) {
          return jsonResponse(
            { error: `Shop ID "${shopId}" is already registered to another Google account.` },
            403,
            origin
          )
        }

        const now = Date.now()
        const resolvedOwnerName = (body.owner_name || session.name || 'Store Counter').trim()
        // Upsert into shops bound strictly to session.email
        await env.DB.prepare(
          `INSERT INTO shops (shop_id, shop_name, owner_name, owner_email, device_id, status, last_active_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'online', ?, datetime('now'))
           ON CONFLICT(shop_id) DO UPDATE SET
             shop_name = excluded.shop_name,
             owner_name = CASE WHEN excluded.owner_name != '' THEN excluded.owner_name ELSE shops.owner_name END,
             owner_email = excluded.owner_email,
             device_id = CASE WHEN excluded.device_id != '' THEN excluded.device_id ELSE shops.device_id END,
             status = 'online',
             last_active_at = excluded.last_active_at,
             updated_at = datetime('now')`
        )
          .bind(shopId, shopName, resolvedOwnerName, session.email, body.device_id || '', now)
          .run()

        // Ensure analytics row exists
        await env.DB.prepare(
          `INSERT OR IGNORE INTO shop_analytics (shop_id, total_prints, total_pages_printed, total_scans, total_revenue)
           VALUES (?, 0, 0, 0, 0.0)`
        )
          .bind(shopId)
          .run()

        return jsonResponse(
          { ok: true, shop_id: shopId, shop_name: shopName, owner_email: session.email, status: 'online' },
          200,
          origin
        )
      }

      // Shop Heartbeat (emitted every 30s by Desktop Counter)
      if (url.pathname === '/api/shops/heartbeat' && request.method === 'POST') {
        const session = await requireShopSession(request, url, secret)
        if (!session) return jsonResponse({ error: 'Unauthorized' }, 401, origin)

        const body = (await request.json()) as { shop_id: string }
        const shopId = (body.shop_id || '').trim().toLowerCase()
        if (!shopId) return jsonResponse({ error: 'shop_id required' }, 400, origin)

        if (!(await canAccessShop(env, shopId, session.email, superAdminEmail))) {
          return jsonResponse({ error: 'Forbidden: You do not own this shop' }, 403, origin)
        }

        const now = Date.now()
        await env.DB.prepare(
          `UPDATE shops SET status = 'online', last_active_at = ?, updated_at = datetime('now') WHERE shop_id = ?`
        )
          .bind(now, shopId)
          .run()

        return jsonResponse({ ok: true, timestamp: now }, 200, origin)
      }

      // Get Shop Status (For Customer Upload Portal to check if counter is Open)
      const shopStatusMatch = url.pathname.match(/^\/api\/shops\/([^/]+)\/status$/)
      if (shopStatusMatch && request.method === 'GET') {
        const shopId = shopStatusMatch[1].toLowerCase()
        const shop = await env.DB.prepare(
          `SELECT shop_id, shop_name, owner_name, status, last_active_at FROM shops WHERE shop_id = ?`
        )
          .bind(shopId)
          .first<{ shop_id: string; shop_name: string; owner_name: string; status: string; last_active_at: number }>()

        if (!shop) {
          return jsonResponse({ ok: false, error: 'Shop not found', is_live: false }, 404, origin)
        }

        const isLive = shop.last_active_at ? Date.now() - shop.last_active_at <= 90_000 : false
        return jsonResponse({ ok: true, shop, is_live: isLive }, 200, origin)
      }

      // -------------------------------------------------------------
      // 3. CUSTOMER FILE UPLOAD (R2 STORAGE + D1 METADATA)
      // -------------------------------------------------------------
      if (url.pathname === '/api/jobs/upload' && request.method === 'POST') {
        const formData = await request.formData()
        const file = formData.get('file') as File | null
        const shopId = String(formData.get('shop_id') || '').trim().toLowerCase()
        const customerName = String(formData.get('customer_name') || 'Guest').trim()
        const customerPhone = String(formData.get('customer_phone') || '').trim()
        const pages = parseInt(String(formData.get('pages') || '1'), 10) || 1
        const copies = parseInt(String(formData.get('copies') || '1'), 10) || 1
        const colorMode = String(formData.get('color_mode') || 'bw') === 'color' ? 'color' : 'bw'
        const paperSize = String(formData.get('paper_size') || 'A4')
        const orientation = String(formData.get('orientation') || 'portrait')
        const isCard = parseInt(String(formData.get('is_card') || '0'), 10) === 1 ? 1 : 0
        const cardLayout = String(formData.get('card_layout') || '')
        const totalPrice = parseFloat(String(formData.get('total_price') || '0')) || 0.0
        const clientSessionId = String(formData.get('client_session_id') || '')

        if (!file || !shopId) {
          return jsonResponse({ error: 'file and shop_id are required' }, 400, origin)
        }

        // Generate distinct job id and R2 key
        const jobId = `job_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`
        const safeOriginalName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const r2Key = `${shopId}/${jobId}_${safeOriginalName}`

        // Upload to Cloudflare R2
        const fileBuffer = await file.arrayBuffer()
        await env.BUCKET.put(r2Key, fileBuffer, {
          httpMetadata: {
            contentType: file.type || 'application/pdf',
            contentDisposition: `inline; filename="${safeOriginalName}"`,
          },
          customMetadata: {
            shopId,
            jobId,
            customerName,
          },
        })

        // Insert record into Cloudflare D1
        await env.DB.prepare(
          `INSERT INTO print_jobs (
             id, shop_id, customer_name, customer_phone, file_key, file_name, file_size,
             content_type, pages, copies, color_mode, paper_size, orientation, is_card,
             card_layout, total_price, payment_status, status, client_session_id
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending', ?)`
        )
          .bind(
            jobId,
            shopId,
            customerName,
            customerPhone,
            r2Key,
            file.name,
            fileBuffer.byteLength,
            file.type || 'application/pdf',
            pages,
            copies,
            colorMode,
            paperSize,
            orientation,
            isCard,
            cardLayout,
            totalPrice,
            clientSessionId
          )
          .run()

        // Update real-time analytics table
        const scanIncrement = isCard === 1 ? 1 : 0
        const printIncrement = isCard === 1 ? 0 : 1
        const pagesTotal = pages * copies

        await env.DB.prepare(
          `INSERT INTO shop_analytics (shop_id, total_prints, total_pages_printed, total_scans, total_revenue, last_order_at)
           VALUES (?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(shop_id) DO UPDATE SET
             total_prints = total_prints + ?,
             total_pages_printed = total_pages_printed + ?,
             total_scans = total_scans + ?,
             total_revenue = total_revenue + ?,
             last_order_at = datetime('now')`
        )
          .bind(
            shopId,
            printIncrement,
            pagesTotal,
            scanIncrement,
            totalPrice,
            printIncrement,
            pagesTotal,
            scanIncrement,
            totalPrice
          )
          .run()

        return jsonResponse(
          {
            ok: true,
            job_id: jobId,
            file_key: r2Key,
            message: 'Order uploaded successfully to AuraPrint cloud queue',
          },
          201,
          origin
        )
      }

      // -------------------------------------------------------------
      // 4. SHOP QUEUE & DOCUMENT RETRIEVAL (ROW-LEVEL ISOLATED)
      // -------------------------------------------------------------
      // Fetch jobs for a shop (strictly requires Google OAuth ownership of shop_id)
      const shopJobsMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)$/)
      if (shopJobsMatch && request.method === 'GET') {
        const session = await requireShopSession(request, url, secret)
        if (!session) return jsonResponse({ error: 'Unauthorized: Google Sign-In required' }, 401, origin)

        const shopId = shopJobsMatch[1].toLowerCase()
        if (!(await canAccessShop(env, shopId, session.email, superAdminEmail))) {
          return jsonResponse({ error: 'Forbidden: Shop belongs to another Google account' }, 403, origin)
        }

        const statusFilter = url.searchParams.get('status') || 'pending'

        let query = `SELECT * FROM print_jobs WHERE shop_id = ?`
        const params: unknown[] = [shopId]

        if (statusFilter !== 'all') {
          query += ` AND status = ?`
          params.push(statusFilter)
        }
        query += ` ORDER BY created_at DESC LIMIT 100`

        const stmt = env.DB.prepare(query)
        const { results } = await stmt.bind(...params).all()

        return jsonResponse({ ok: true, jobs: results }, 200, origin)
      }

      // Download file bytes from R2 (verifies shop ownership)
      const downloadMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)\/download$/)
      if (downloadMatch && request.method === 'GET') {
        const session = await requireShopSession(request, url, secret)
        if (!session) return jsonResponse({ error: 'Unauthorized: Google Sign-In required' }, 401, origin)

        const jobId = downloadMatch[1]
        const job = await env.DB.prepare(`SELECT * FROM print_jobs WHERE id = ?`).bind(jobId).first<{
          shop_id: string
          file_key: string
          file_name: string
          content_type: string
        }>()

        if (!job) return jsonResponse({ error: 'Job not found' }, 404, origin)
        if (!(await canAccessShop(env, job.shop_id, session.email, superAdminEmail))) {
          return jsonResponse({ error: 'Forbidden: Access denied' }, 403, origin)
        }

        const object = await env.BUCKET.get(job.file_key)
        if (!object) return jsonResponse({ error: 'File expired or deleted' }, 404, origin)

        const headers = new Headers()
        object.writeHttpMetadata(headers)
        const isPdf = job.file_name.toLowerCase().endsWith('.pdf') || (job.content_type || '').toLowerCase().includes('pdf')
        if (isPdf) {
          headers.set('Content-Type', 'application/pdf')
        } else if (!headers.get('Content-Type')) {
          headers.set('Content-Type', job.content_type || 'application/octet-stream')
        }
        headers.set('etag', object.httpEtag)
        headers.set('Content-Disposition', `inline; filename="${job.file_name}"`)
        headers.set('Access-Control-Allow-Origin', origin || '*')
        headers.set('X-Content-Type-Options', 'nosniff')

        return new Response(object.body, { headers })
      }

      // Update job status (Printed / Rejected) -> AUTO DELETE FROM R2
      const statusUpdateMatch = url.pathname.match(/^\/api\/jobs\/([^/]+)\/status$/)
      if (statusUpdateMatch && request.method === 'POST') {
        const session = await requireShopSession(request, url, secret)
        if (!session) return jsonResponse({ error: 'Unauthorized: Google Sign-In required' }, 401, origin)

        const jobId = statusUpdateMatch[1]
        const body = (await request.json()) as { status: 'printed' | 'rejected'; payment_status?: string }
        const newStatus = body.status === 'printed' ? 'printed' : 'rejected'

        const job = await env.DB.prepare(`SELECT * FROM print_jobs WHERE id = ?`).bind(jobId).first<{
          file_key: string
          shop_id: string
        }>()

        if (!job) return jsonResponse({ error: 'Job not found' }, 404, origin)
        if (!(await canAccessShop(env, job.shop_id, session.email, superAdminEmail))) {
          return jsonResponse({ error: 'Forbidden: Access denied' }, 403, origin)
        }

        // 1. Update D1 status
        await env.DB.prepare(
          `UPDATE print_jobs SET status = ?, printed_at = datetime('now') WHERE id = ?`
        )
          .bind(newStatus, jobId)
          .run()

        // 2. AUTO-DELETE: Purge file from Cloudflare R2 bucket immediately
        try {
          await env.BUCKET.delete(job.file_key)
        } catch (e) {
          console.warn(`R2 delete warning for ${job.file_key}:`, e)
        }

        return jsonResponse({ ok: true, job_id: jobId, status: newStatus, file_deleted: true }, 200, origin)
      }

      // Reject all pending jobs for a shop -> Purge all files from R2
      if (url.pathname === '/api/jobs/reject-all' && request.method === 'POST') {
        const session = await requireShopSession(request, url, secret)
        if (!session) return jsonResponse({ error: 'Unauthorized: Google Sign-In required' }, 401, origin)

        const body = (await request.json()) as { shop_id: string }
        const shopId = (body.shop_id || '').toLowerCase()
        if (!shopId) return jsonResponse({ error: 'shop_id required' }, 400, origin)
        if (!(await canAccessShop(env, shopId, session.email, superAdminEmail))) {
          return jsonResponse({ error: 'Forbidden: Access denied' }, 403, origin)
        }

        const { results } = await env.DB.prepare(
          `SELECT id, file_key FROM print_jobs WHERE shop_id = ? AND status = 'pending'`
        )
          .bind(shopId)
          .all<{ id: string; file_key: string }>()

        // Update in D1
        await env.DB.prepare(
          `UPDATE print_jobs SET status = 'rejected' WHERE shop_id = ? AND status = 'pending'`
        )
          .bind(shopId)
          .run()

        // Bulk delete from R2 in background
        if (results && results.length > 0) {
          ctx.waitUntil(
            Promise.all(results.map(r => env.BUCKET.delete(r.file_key).catch(() => {})))
          )
        }

        return jsonResponse({ ok: true, rejected_count: results ? results.length : 0 }, 200, origin)
      }

      // -------------------------------------------------------------
      // 5. SUPER ADMIN PORTAL (EXCLUSIVE TO suryasaya096@gmail.com)
      // -------------------------------------------------------------
      if (url.pathname === '/api/admin/login' && request.method === 'POST') {
        const body = (await request.json()) as { email?: string; password?: string }
        const email = (body.email || '').trim().toLowerCase()
        const password = body.password || ''

        // Strictly verify that only the user's specific email can log in
        if (email !== superAdminEmail) {
          return jsonResponse({ ok: false, error: 'Unauthorized: Access restricted to platform super admin' }, 403, origin)
        }

        const validPassword = env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASS
        if (password !== validPassword) {
          return jsonResponse({ ok: false, error: 'Invalid admin credentials' }, 401, origin)
        }

        // Issue signed JWT token valid for 24 hours
        const token = await signJwt(
          {
            email: superAdminEmail,
            role: 'super_admin',
            exp: Math.floor(Date.now() / 1000) + 86400,
          },
          secret
        )

        return jsonResponse(
          {
            ok: true,
            token,
            admin: {
              email: superAdminEmail,
              role: 'super_admin',
            },
          },
          200,
          origin
        )
      }

      // Admin Analytics Data Endpoint (Requires Bearer token)
      if (url.pathname === '/api/admin/analytics' && request.method === 'GET') {
        const authHeader = request.headers.get('Authorization') || ''
        const token = authHeader.replace(/^Bearer\s+/i, '').trim()

        const session = await verifyJwt(token, secret)
        if (!session || (session.email as string)?.toLowerCase() !== superAdminEmail) {
          return jsonResponse({ error: 'Unauthorized: Valid admin token required' }, 401, origin)
        }

        // 1. Total shops aggregate
        const shopsCount = await env.DB.prepare(`SELECT count(*) as count FROM shops`).first<{ count: number }>()

        // 2. Global analytics totals
        const globalStats = await env.DB.prepare(
          `SELECT
             COALESCE(SUM(total_prints), 0) as total_prints,
             COALESCE(SUM(total_pages_printed), 0) as total_pages,
             COALESCE(SUM(total_scans), 0) as total_scans,
             COALESCE(SUM(total_revenue), 0) as total_revenue
           FROM shop_analytics`
        ).first<{ total_prints: number; total_pages: number; total_scans: number; total_revenue: number }>()

        // 3. Shop-by-shop breakdown
        const now = Date.now()
        const { results: shopsList } = await env.DB.prepare(
          `SELECT
             s.shop_id,
             s.shop_name,
             s.owner_name,
             s.owner_email,
             s.status,
             s.last_active_at,
             s.created_at,
             COALESCE(a.total_prints, 0) as prints_count,
             COALESCE(a.total_scans, 0) as scans_count,
             COALESCE(a.total_revenue, 0) as revenue_amount,
             (SELECT count(*) FROM print_jobs pj WHERE pj.shop_id = s.shop_id AND pj.status = 'pending') as pending_jobs
           FROM shops s
           LEFT JOIN shop_analytics a ON s.shop_id = a.shop_id
           ORDER BY s.created_at DESC`
        ).all()

        const formattedShops = (shopsList || []).map((s: Record<string, unknown>) => {
          const lastActive = Number(s.last_active_at) || 0
          const isLive = lastActive > 0 && now - lastActive <= 90_000
          return {
            ...s,
            is_live: isLive,
          }
        })

        // 4. Recent print & scan activity stream
        const { results: recentJobs } = await env.DB.prepare(
          `SELECT id, shop_id, customer_name, file_name, pages, copies, color_mode, is_card, total_price, status, created_at
           FROM print_jobs
           ORDER BY created_at DESC
           LIMIT 50`
        ).all()

        return jsonResponse(
          {
            ok: true,
            summary: {
              total_shops: shopsCount?.count || 0,
              total_prints: globalStats?.total_prints || 0,
              total_pages: globalStats?.total_pages || 0,
              total_scans: globalStats?.total_scans || 0,
              total_revenue: globalStats?.total_revenue || 0.0,
            },
            shops: formattedShops,
            recent_activity: recentJobs || [],
            generated_at: new Date().toISOString(),
          },
          200,
          origin
        )
      }

      return jsonResponse({ error: 'Endpoint not found' }, 404, origin)
    } catch (err: unknown) {
      console.error('Worker API error:', err)
      return jsonResponse(
        { error: 'Internal Server Error', message: err instanceof Error ? err.message : String(err) },
        500,
        origin
      )
    }
  },
}
