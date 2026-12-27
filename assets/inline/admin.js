
const API='https://api.luluscpns.biz.id/api';
function sessTok(){try{return localStorage.getItem('sess')||''}catch(e){return ''}}
async function api(p,body,method='GET'){
  const r=await fetch(API+p,{method,credentials:'include',
    headers:Object.assign(body?{'Content-Type':'application/json'}:{},sessTok()?{'X-Session':sessTok()}:{}),
    body:body?JSON.stringify(body):undefined});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data){
    const error=new Error(data?.detail||'Belum bisa memuat data. Coba lagi, ya.');
    error.status=r.status;
    throw error;
  }
  return data;
}
const esc=s=>String(s??'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
function fmt(n){return Number.isFinite(Number(n))?'Rp '+Number(n).toLocaleString('id-ID'):'Nominal tidak tersedia'}
function paymentTierLabel(tier,months){
  return ({pro:'Pro · 1 bulan',ultra:'Ultra · 1 bulan',max:'Paket Lulus · 1 tahun'})[tier]
    || `${String(tier||'Pro')} · ${months} bulan`;
}
let selectedPaymentAction = null;
function adminFailure(box,error,retry,ownerOnly=false){
  box.replaceChildren();
  const p=document.createElement('p');
  p.className='empty';
  p.textContent=ownerOnly?'Rincian pembayaran hanya tersedia bagi owner. Statistik dan daftar user tetap dapat dibuka.':
    error instanceof TypeError?'Koneksi terputus. Cek internet lalu coba lagi, ya.':
    error.status===401||error.status===404?'Halaman admin tidak tersedia. Jika kamu admin, login dari beranda lalu coba lagi.':
    error.status===429?'Tunggu sebentar, lalu muat ulang data.':
    error.status===409?'Bukti sudah diproses. Muat ulang daftar pembayaran untuk melihat status terbaru.':
    'Data belum bisa dibuka. Coba muat ulang, ya.';
  box.append(p);
  if(retry){
    const b=document.createElement('button');b.className='quiet';b.textContent='Coba lagi';
    b.onclick=retry;box.append(b);
  }
}
function adminEmpty(box,text){box.innerHTML='<p class="empty">'+esc(text)+'</p>';}
async function loadStats(){
  try{
    const s=await api('/admin/stats');
    const cells=[['Users',s.users],['Pro aktif',s.pro_now],['Join hari ini',s.joined_today],
      ['Google users',s.google_users],['Jawaban',s.answers],['Jawaban hari ini',s.answers_today],
      ['Tryout total',s.tryouts],['Tryout hari ini',s.tryouts_today]];
    if(s.owner)cells.push(['Revenue (bukti asli)',fmt(s.revenue_approved)+' · '+s.payers+' pembayar'],['Pending bayar',s.pending_payments]);
    cells.push(['Affiliate approved',s.affiliates],['Referrals',s.referrals],['Bank soal',s.bank]);
    document.getElementById('stats').innerHTML=cells.map(c=>`<div class="stat"><b>${esc(c[1])}</b><span>${c[0]}</span></div>`).join('');
    document.getElementById('msg').textContent='Admin siap digunakan.';
  }catch(e){
    adminFailure(document.getElementById('msg'),e,loadStats);
  }
}
async function loadPays(){
  try{
    const d=await api('/admin/payments');
    const box=document.getElementById('pays');
    if(!d.pending.length){adminEmpty(box,'Tidak ada pembayaran yang menunggu.');return;}
    const table=document.createElement('table');
    table.innerHTML='<thead><tr><th>ID</th><th>ID pengguna</th><th>Paket</th><th>Nominal</th><th>Waktu</th><th>Status</th><th>Tindakan</th></tr></thead>';
    const tbody=document.createElement('tbody');
    for(const payment of d.pending){
      const row=document.createElement('tr');
      const cells=[payment.id,String(payment.chat_id),paymentTierLabel(payment.tier||'pro',payment.months),fmt(payment.amount_idr),payment.ts,'Menunggu'];
      for(const value of cells){const cell=document.createElement('td');cell.textContent=String(value??'');row.append(cell);}
      const actions=document.createElement('td');
      for(const action of ['approve','reject']){
        const button=document.createElement('button');
        button.className=action==='approve'?'ok':'no';
        button.textContent=action==='approve'?'Setujui':'Tolak';
        button.setAttribute('aria-label',`${button.textContent} pembayaran ${payment.id}`);
        button.addEventListener('click',()=>payAct(action,payment.id,String(payment.chat_id),payment.months,payment.tier||'pro',payment.amount_idr));
        actions.append(button);
      }
      row.append(actions);tbody.append(row);
    }
    table.append(tbody);box.replaceChildren(table);
  }catch(e){ adminFailure(document.getElementById('pays'),e,loadPays,e.status===404); }
}
function payAct(act,id,chatId,months=1,tier='pro',amount=0){
  if(!['approve','reject'].includes(act))return;
  selectedPaymentAction={act,id,chatId:String(chatId),months,tier,amount};
  document.getElementById('paymentActionTitle').textContent=act==='approve'?'Setujui pembayaran?':'Tolak pembayaran?';
  document.getElementById('paymentActionHelp').textContent=act==='approve'
    ?'Paket akan diaktifkan setelah keputusan pembayaran diterima.'
    :'Pembayaran ini akan ditandai ditolak setelah keputusan diterima.';
  document.getElementById('paymentActionId').textContent=String(id);
  document.getElementById('paymentActionUser').textContent=String(chatId);
  document.getElementById('paymentActionPlan').textContent=paymentTierLabel(tier,months);
  document.getElementById('paymentActionAmount').textContent=fmt(amount);
  document.getElementById('paymentActionStatus').textContent='Menunggu verifikasi';
  document.getElementById('paymentActionConfirm').textContent=act==='approve'?'Setujui pembayaran':'Tolak pembayaran';
  document.getElementById('paymentActionConfirm').className='primary '+(act==='approve'?'gold':'');
  const notice=document.getElementById('paymentActionMsg');notice.replaceChildren();notice.className='notice';
  UiDialog.open(document.getElementById('paymentActionDialog'));
}
async function confirmPaymentAction(){
  const selected=selectedPaymentAction;
  if(!selected)return;
  const button=document.getElementById('paymentActionConfirm'),dialog=document.getElementById('paymentActionDialog');
  dialog.setAttribute('aria-busy','true');
  dialog.querySelectorAll('button').forEach(item=>item.disabled=true);
  const notice=document.getElementById('paymentActionMsg');notice.textContent='Mengirim keputusan…';
  // R3-H01: settle by the proof ROW ID — chat_id travels as a quoted string
  // (unquoted big IDs lose precision in JS and approve the wrong user)
  try{
    await api('/admin/payments/'+selected.act,{payment_id:selected.id,chat_id:selected.chatId,months:selected.months,tier:selected.tier},'POST');
    selectedPaymentAction=null;
    UiDialog.close(dialog);
    loadPays(); loadStats();
  }catch(e){
    notice.replaceChildren();notice.className='notice error';
    notice.textContent=e instanceof TypeError?'Koneksi terputus. Keputusan belum dikonfirmasi. Coba lagi.':'Keputusan belum dikonfirmasi. '+(e.message||'Coba lagi.');
  }finally{
    dialog.setAttribute('aria-busy','false');
    dialog.querySelectorAll('button').forEach(item=>item.disabled=false);
    if(dialog.open) button.focus({preventScroll:true});
  }
}
async function loadUsers(){
  try{
    const d=await api('/admin/users');
    if(!d.users.length){adminEmpty(document.getElementById('users'),'Belum ada akun yang bisa ditampilkan.');return;}
    document.getElementById('users').innerHTML='<table><tr><th>Chat ID</th><th>Username</th><th>Plan</th><th>Expired</th><th>Join</th><th>Blokir</th></tr>'+
      d.users.map(u=>`<tr><td>${esc(String(u.chat_id))}</td><td>${esc(u.username)}</td><td><b class="cardTag">${esc(u.plan)}</b></td><td>${esc(u.plan_expires||'')}</td><td>${esc((u.joined||'').slice(0,16))}</td><td>${u.blocked?'Diblokir':'Aktif'}</td></tr>`).join('')+'</table>';
  }catch(e){ adminFailure(document.getElementById('users'),e,loadUsers); }
}
async function loadTryouts(){
  try{
    const d=await api('/admin/tryouts');
    if(!d.tryouts.length){adminEmpty(document.getElementById('tryouts'),'Belum ada try-out yang tercatat.');return;}
    document.getElementById('tryouts').innerHTML='<table><tr><th>ID</th><th>Chat ID</th><th>Status</th><th>Mulai</th></tr>'+
      d.tryouts.map(t=>`<tr><td>${esc(String(t.id))}</td><td>${esc(String(t.chat_id))}</td><td>${esc(t.status)}</td><td>${esc((t.started||'').slice(0,16))}</td></tr>`).join('')+'</table>';
  }catch(e){ adminFailure(document.getElementById('tryouts'),e,loadTryouts); }
}
loadStats(); loadPays(); loadUsers(); loadTryouts();
