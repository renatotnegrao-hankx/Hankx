/* =====================================================================
   HANKX Finanças — configuração
   Preencha os 2 campos do Supabase (Project Settings → API) e publique.
   Enquanto estiverem vazios, o app funciona no modo antigo (login único,
   dados só no aparelho/GitHub).
   ===================================================================== */
window.HANKX_CONFIG = {
  supabaseUrl: 'https://ffpahcsofmjpcqpmpmxp.supabase.co',        // ex.: 'https://abcdefghijkl.supabase.co'
  supabaseAnonKey: 'sb_publishable_XKM7v7yDP7usIAAyguQskw_RjUUn46Q',    // a chave "anon public" (pode ficar no site, é pública)
  playPackage: 'br.com.hankx.financas',
  playSkus: { mensal: 'premium_mensal', anual: 'premium_anual' }, // IDs das assinaturas no Play Console
  // Anúncios (AdMob) — só no app Android nativo, só no plano Grátis.
  // Hoje estão os IDs de TESTE do Google. Troque pelos seus (AdMob → Apps → Blocos de anúncios) e ponha testing:false.
  admob: { testing: true, banner: 'ca-app-pub-3940256099942544/9214589741', interstitial: 'ca-app-pub-3940256099942544/1033173712' }
};
