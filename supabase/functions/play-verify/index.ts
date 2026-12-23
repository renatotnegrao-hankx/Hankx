// HANKX Finanças — confere compras feitas no app Android (Google Play) e libera o Premium.
// Assinaturas: premium_mensal, premium_anual. Produto único: premium_vitalicio.
// Segredos: GOOGLE_SERVICE_ACCOUNT (conteúdo do .json da conta de serviço), PLAY_PACKAGE (br.com.hankx.financas)
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const PRICE: Record<string, number> = { mensal: 12.9, anual: 99.9, vitalicio: 299.9 };

async function googleToken(sa: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(sig)}` }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('Falha ao autenticar no Google: ' + JSON.stringify(j));
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return json({ error: 'Faça login.' }, 401);
    const { purchaseToken, sku } = await req.json();
    if (!purchaseToken) return json({ error: 'Compra sem token.' }, 400);

    if (!['premium_mensal', 'premium_anual', 'premium_vitalicio'].includes(sku)) return json({ error: 'Produto desconhecido.' }, 400);

    const pkg = Deno.env.get('PLAY_PACKAGE') ?? 'br.com.hankx.financas';
    const access = await googleToken(JSON.parse(Deno.env.get('GOOGLE_SERVICE_ACCOUNT')!));
    const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}/purchases`;
    const H = { Authorization: `Bearer ${access}` };
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    // um comprovante vale para uma única conta
    const { data: owners, error: ownErr } = await admin.from('profiles').select('id').eq('provider_ref', purchaseToken).neq('id', user.id).limit(1);
    if (ownErr) throw ownErr;
    if (owners?.length) return json({ error: 'Esta compra já está ligada a outra conta.' }, 409);
    let active = false, until: string | null = null, plan = 'mensal', orderId = '';

    if (sku && String(sku).includes('vitalicio')) {
      const r = await fetch(`${base}/products/${sku}/tokens/${encodeURIComponent(purchaseToken)}`, { headers: H });
      const p = await r.json();
      if (!r.ok) return json({ error: 'Google Play recusou a consulta.', detail: p }, 502);
      active = p.purchaseState === 0; plan = 'vitalicio'; until = '9999-12-31T00:00:00Z'; orderId = p.orderId || purchaseToken;
      if (active && p.acknowledgementState === 0) {
        const k = await fetch(`${base}/products/${sku}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: '{}' });
        if (!k.ok) throw new Error('Falha ao confirmar a compra no Google: ' + k.status);
      }
    } else {
      const r = await fetch(`${base}/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`, { headers: H });
      const s = await r.json();
      if (!r.ok) return json({ error: 'Google Play recusou a consulta.', detail: s }, 502);
      const items = s.lineItems || [];
      until = items.map((i: any) => i.expiryTime).sort().pop() || null;
      // assinatura cancelada continua valendo até o fim do período pago
      active = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'].includes(s.subscriptionState)
        && !!until && Date.parse(until) > Date.now();
      const productId = items[0]?.productId || '';
      plan = productId.includes('anual') ? 'anual' : 'mensal'; orderId = s.latestOrderId || purchaseToken;
      if (active && s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' && productId) {
        const k = await fetch(`${base}/subscriptions/${productId}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: '{}' });
        if (!k.ok) throw new Error('Falha ao confirmar a compra no Google: ' + k.status);
      }
    }
    if (active && until) {
      await admin.from('payments').upsert({ user_id: user.id, email: user.email, provider: 'googleplay', plan, amount: PRICE[plan], status: 'approved', external_id: 'gp:' + orderId },
        { onConflict: 'external_id', ignoreDuplicates: true });
      await admin.from('profiles').update({ premium_until: until, plan, provider: 'googleplay', provider_ref: purchaseToken }).eq('id', user.id);
    }
    return json({ active, until });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
