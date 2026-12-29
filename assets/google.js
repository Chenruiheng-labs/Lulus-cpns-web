window.onGoogleReady = function(){
    google.accounts.id.initialize({
      client_id: '191646451817-ru23c6o01vobl8vh3kj2hnfmju519b36.apps.googleusercontent.com',
      callback: async resp => {
        try{
          const res = await api('/auth/google', {credential: resp.credential}, 'POST');
          saveSess(res.token||'');
          try { sessionStorage.setItem('me', JSON.stringify(res.user)); } catch {}
          boot();
        }catch(e){ showError(byId('loginMsg'), e, null, {scroll:true}); }
      }
    });
    renderGoogleSignIn();
  };
  let googleButtonWidth = 0;
  function renderGoogleSignIn() {
    const container = document.getElementById('gbtn');
    if (!container || !window.google?.accounts) return;
    const width = Math.min(320, Math.floor(container.getBoundingClientRect().width));
    // Hidden login cards are measured again when they become visible.
    if (width < 200 || (width === googleButtonWidth && container.childElementCount)) return;
    googleButtonWidth = width;
    google.accounts.id.renderButton(container,
      {theme:'outline', size:'large', text:'signin_with', shape:'pill', width, locale:'id'});
  }
  const googleContainer = document.getElementById('gbtn');
  if (googleContainer && window.ResizeObserver) new ResizeObserver(renderGoogleSignIn).observe(googleContainer);
  window.addEventListener('resize', renderGoogleSignIn);
  window.addEventListener('load', () => {
    if (window.google?.accounts) onGoogleReady();
    else document.querySelector('script[src*="gsi/client"]')?.addEventListener('load', onGoogleReady, {once: true});
  });
