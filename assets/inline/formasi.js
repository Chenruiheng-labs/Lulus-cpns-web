
const API_DATA = 'formasi-data.json?v=2';
let DATA = {instansi: [], updated: '', source: ''};
let filter = 'all';
const fmt = n => n == null ? '—' : n.toLocaleString('id-ID');
const typeLabel = t => t === 'kementerian' ? 'KEMENTERIAN' : 'LEMBAGA';
const typeIcon = t => t === 'kementerian'
  ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h2M11 8h2M15 8h2M7 12h2M11 12h2M15 12h2M7 16h10"/></svg>'
  : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 5-9 5-9-5z"/><path d="M5 10v6M12 13v6M19 10v6M3 21h18"/></svg>';

function ratioClass(i){ if (!i.slot || !i.pendaftar) return 'unk'; const r = i.pendaftar / i.slot; return r <= 3 ? '' : (r <= 10 ? 'mid' : 'hot'); }

function setFilter(f, btn){
  filter = f;
  document.querySelectorAll('.filters button').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed','false'); });
  btn.classList.add('on');
  btn.setAttribute('aria-pressed','true');
  render();
}

function ratioText(i){
  if (i.slot && i.pendaftar) return '1 : ' + (i.pendaftar / i.slot).toLocaleString('id-ID', {maximumFractionDigits: 1});
  return '1 : ?';
}

function matches(i){
  const q = (document.getElementById('q').value || '').toLowerCase().trim();
  if (q && !(i.name.toLowerCase().includes(q) || (i.jabatan || []).some(j => j.toLowerCase().includes(q)))) return false;
  if (filter === 'easy') return i.slot && i.pendaftar && (i.pendaftar / i.slot) <= 3;
  if (filter !== 'all') return i.type === filter;
  return true;
}

function render(){
  const list = document.getElementById('list');
  const kem = DATA.instansi.filter(i => i.type === 'kementerian' && matches(i));
  const lem = DATA.instansi.filter(i => i.type !== 'kementerian' && matches(i));
  const card = i => `<div class="fcard">
    <div class="tagRow">
      <span class="tag">${typeIcon(i.type)} ${typeLabel(i.type)}</span>
      <span class="ratio ${ratioClass(i)}">${ratioText(i)}</span>
    </div>
    <div class="fname">${i.name}</div>
    <div class="statRow">
      <div class="stat"><b>${fmt(i.slot)}</b><span>slot</span></div>
      <div class="stat"><b>${fmt(i.pendaftar)}</b><span>pendaftar</span></div>
      <button class="dl" onclick="downloadCsv(${DATA.instansi.indexOf(i)})">⬇ Detail Formasi (CSV)</button>
    </div>
    ${i.jabatan && i.jabatan.length ? `<div class="jabatan">Jabatan: <b>${i.jabatan.join(', ')}</b></div>` : ''}
  </div>`;
  let html = '';
  if (kem.length){ html += `<div class="sectHead"><h2>Kementerian</h2><span>${kem.length} instansi</span></div>` + kem.map(card).join(''); }
  if (lem.length){ html += `<div class="sectHead"><h2>Lembaga & Instansi Lain</h2><span>${lem.length} instansi</span></div>` + lem.map(card).join(''); }
  list.innerHTML = html || '<div class="empty">Tidak ada formasi yang cocok. Coba kata kunci lain 🤔</div>';
}

function downloadCsv(idx){
  const i = DATA.instansi[idx];
  const rows = [['Instansi', i.name], ['Tipe', typeLabel(i.type)], ['Slot (formasi)', i.slot], ['Pendaftar', i.pendaftar ?? 'belum tersedia'], ['Rasio', ratioText(i)]].concat((i.jabatan || []).map((j, x) => [`Jabatan ${x + 1}`, j]));
  const csv = '\uFEFF' + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  a.download = 'formasi-' + i.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}

async function loadFormasi(){
  const list=document.getElementById('list'),meta=document.getElementById('metaNote');
  list.setAttribute('aria-busy','true');
  list.innerHTML='<div class="skeleton" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
  try{
    const r=await fetch(API_DATA);
    if(!r.ok)throw new Error('Formasi belum bisa dimuat. Cek koneksi lalu coba lagi.');
    const d=await r.json();
    if(!Array.isArray(d.instansi))throw new Error('Data formasi belum tersedia. Coba lagi nanti.');
    DATA=d;
    meta.textContent='';
    const date=document.createElement('b');date.textContent=d.updated||'tanggal belum tersedia';
    meta.append('📅 Data per ',date,'. ',d.source||'');
    render();
  }catch(e){
    list.replaceChildren();
    const message=document.createElement('p');message.className='notice error';message.textContent=e.message;
    const retry=document.createElement('button');retry.className='quiet';retry.textContent='Muat ulang data';retry.onclick=loadFormasi;
    list.append(message,retry);
    meta.textContent='';
  }finally{list.removeAttribute('aria-busy');}
}
loadFormasi();
