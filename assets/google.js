window.onGoogleReady = function(){
    google.accounts.id.initialize({
      client_id: '191646451817-ru23c6o01vobl8vh3kj2hnfmju519b36.apps.googleusercontent.com',
      callback: async resp => {
        try{
          const res = await api('/auth/google', {credential: resp.credential}, 'POST');
          saveSess(res.token||'');
          try { sessionStorage.setItem('me', JSON.stringify(res.user)); } catch {}
          boot();
        }catch(e){ showError(byId('loginMsg'), e); }
      }
    });
    google.accounts.id.renderButton(document.getElementById('gbtn'),
      {theme:'outline', size:'large', text:'signin_with', shape:'pill', width:Math.min(260, byId('gbtn').clientWidth || 260), locale:'id'});
  };
  window.addEventListener('load', ()=>{ if(window.google && google.accounts) onGoogleReady();
    else document.querySelector('script[src*="gsi/client"]').addEventListener('load', onGoogleReady); });
