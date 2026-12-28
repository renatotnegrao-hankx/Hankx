/* Tema "FoxBills": só no celular. Acrescenta a opção em Ajustes > Perfil de Interface.
   Em tablet e computador a opção não aparece e, se vier da nuvem, vale o tema Padrão. */
(function () {
  const ID = 'foxbills', CLS = 'skin-' + ID, FALL = 'skin-padrao';
  const phone = matchMedia('(max-width:559px), (max-width:899px) and (max-height:559px)');
  const main = document.getElementById('main');
  let hidden = false; // escolhido, mas a tela atual não é de celular

  function option() {
    const ref = main.querySelector('button.opt[data-act="skin"]');
    const old = main.querySelector('button.opt[data-v="' + ID + '"]');
    if (!phone.matches) { if (old) old.remove(); return; }
    if (!ref) return;
    const on = document.body.classList.contains(CLS);
    if (old) { old.classList.toggle('on', on); return; }
    const b = document.createElement('button');
    b.className = 'opt' + (on ? ' on' : '');
    b.dataset.act = 'skin'; b.dataset.v = ID;
    b.innerHTML = '<span class="e">🦊</span><b>FoxBills</b><small>Laranja e azul-marinho</small>';
    ref.after(b);
  }
  function apply() {
    const c = document.body.classList;
    if (!phone.matches && c.contains(CLS)) { hidden = true; c.replace(CLS, FALL); }
    else if (phone.matches && hidden) { hidden = false; if (c.contains(FALL)) c.replace(FALL, CLS); }
    option();
  }
  new MutationObserver(option).observe(main, { childList: true, subtree: true });
  new MutationObserver(apply).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  phone.addEventListener('change', apply);
  // escolher outro tema cancela a volta automática para o FoxBills
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act="skin"]')) hidden = false; }, true);
  apply();
})();
