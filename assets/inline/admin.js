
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
function fmt(n){return 'Rp '+(+n).toLocaleString('id-ID')}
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
    document.getElementById('msg').textContent='✅ Admin OK';
  }catch(e){
    adminFailure(document.getElementById('msg'),e,loadStats);
  }
}
async function loadPays(){
  try{
    const d=await api('/admin/payments');
    const box=document.getElementById('pays');
    if(!d.pending.length){adminEmpty(box,'Tidak ada pembayaran menunggu. ✅');return;}
    box.innerHTML='<table><tr><th>ID</th><th>Chat ID</th><th>Bulan</th><th>Nominal</th><th>Waktu</th><th>Tindakan</th></tr>'+
      d.pending.map(p=>`<tr><td>${p.id}</td><td>${esc(String(p.chat_id))}</td><td>${p.months} bln · ${(p.tier||'pro').toUpperCase()}</td><td>${fmt(p.amount_idr)}</td><td>${esc(p.ts)}</td>
      <td><button class="ok" aria-label="Setujui pembayaran ${p.id}" onclick="payAct('approve',${p.id},'${esc(String(p.chat_id))}',${p.months},'${p.tier||'pro'}')">Setujui</button><button class="no" aria-label="Tolak pembayaran ${p.id}" onclick="payAct('reject',${p.id},'${esc(String(p.chat_id))}')">Tolak</button></td></tr>`).join('')+'</table>';
  }catch(e){ adminFailure(document.getElementById('pays'),e,loadPays,e.status===404); }
}
async function payAct(act,id,chatId,months=1,tier='pro'){
  if(!confirm((act==='approve'?'Setujui ':'Tolak ')+'pembayaran user '+chatId+'?'))return;
  // R3-H01: settle by the proof ROW ID — chat_id travels as a quoted string
  // (unquoted big IDs lose precision in JS and approve the wrong user)
  try{ await api('/admin/payments/'+act,{payment_id:id,chat_id:String(chatId),months,tier},'POST'); loadPays(); loadStats(); }
  catch(e){ adminFailure(document.getElementById('msg'),e,()=>{loadPays();loadStats();}); }
}
async function loadUsers(){
  try{
    const d=await api('/admin/users');
    if(!d.users.length){adminEmpty(document.getElementById('users'),'Belum ada akun yang bisa ditampilkan.');return;}
    document.getElementById('users').innerHTML='<table><tr><th>Chat ID</th><th>Username</th><th>Plan</th><th>Expired</th><th>Join</th><th>Blokir</th></tr>'+
      d.users.map(u=>`<tr><td>${u.chat_id}</td><td>${esc(u.username)}</td><td><b class="cardTag">${esc(u.plan)}</b></td><td>${esc(u.plan_expires||'')}</td><td>${esc((u.joined||'').slice(0,16))}</td><td>${u.blocked?'🚫':''}</td></tr>`).join('')+'</table>';
  }catch(e){ adminFailure(document.getElementById('users'),e,loadUsers); }
}
async function loadTryouts(){
  try{
    const d=await api('/admin/tryouts');
    if(!d.tryouts.length){adminEmpty(document.getElementById('tryouts'),'Belum ada try-out yang tercatat.');return;}
    document.getElementById('tryouts').innerHTML='<table><tr><th>ID</th><th>Chat ID</th><th>Status</th><th>Mulai</th></tr>'+
      d.tryouts.map(t=>`<tr><td>${t.id}</td><td>${t.chat_id}</td><td>${t.status}</td><td>${esc((t.started||'').slice(0,16))}</td></tr>`).join('')+'</table>';
  }catch(e){ adminFailure(document.getElementById('tryouts'),e,loadTryouts); }
}
loadStats(); loadPays(); loadUsers(); loadTryouts();
