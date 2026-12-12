/* Çeviri ucunu gerçekten dener: Google gtx (anahtar gerekmez). */
(async () => {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=' +
    encodeURIComponent('hello world, this is a test of the browser');
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 AdnanBrowser' } });
    if (!r.ok) { console.log('✗ HTTP ' + r.status); process.exit(1); }
    const j = await r.json();
    const out = (j[0] || []).map(x => x[0]).join('');
    console.log('✓ çeviri:', out, '| kaynak dil:', j[2]);
  } catch (e) {
    console.log('✗ hata:', e.message);
    process.exit(1);
  }
})();
