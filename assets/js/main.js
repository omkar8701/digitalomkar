(function(){
  var C = window.SITE_CONFIG || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  $('#yr').textContent = new Date().getFullYear();

  /* nav: solid on scroll, mobile toggle, active section */
  var nav = $('.nav'), toggle = $('.nav__toggle'), menu = $('#menu');
  function onScroll(){ nav.classList.toggle('solid', window.scrollY > 40); }
  onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
  toggle.addEventListener('click', function(){
    var open = menu.classList.toggle('open');
    nav.classList.toggle('openm', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('#menu a').forEach(function(a){ a.addEventListener('click', function(){ menu.classList.remove('open'); nav.classList.remove('openm'); toggle.setAttribute('aria-expanded','false'); }); });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && menu.classList.contains('open')){ menu.classList.remove('open'); toggle.focus(); } });

  var links = {};
  $$('#menu a[data-s]').forEach(function(a){ links[a.dataset.s] = a; });
  if('IntersectionObserver' in window){
    var so = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){
          Object.keys(links).forEach(function(k){ links[k].classList.remove('active'); links[k].removeAttribute('aria-current'); });
          var l = links[e.target.id]; if(l){ l.classList.add('active'); l.setAttribute('aria-current','true'); }
        }
      });
    }, {rootMargin:'-45% 0px -50% 0px'});
    $$('main > section[id]').forEach(function(s){ so.observe(s); });

    /* scroll reveals with light stagger */
    var ro = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, {threshold:.12});
    $$('.reveal').forEach(function(el,i){
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib,6)*0.08+'s'); ro.observe(el);
    });
  } else { $$('.reveal').forEach(function(el){ el.classList.add('in'); }); }

  /* lightbox */
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbCap = $('#lb-cap'), last;
  $$('.pcard__btn').forEach(function(b){
    b.addEventListener('click', function(){
      last = b;
      var img = $('img', b);
      lbImg.src = b.dataset.full; lbImg.alt = img.alt;
      lbCap.textContent = b.getAttribute('aria-label').replace('Expand: ','');
      if(lb.showModal) lb.showModal(); else lb.setAttribute('open','');
    });
  });
  $('.lb__close').addEventListener('click', function(){ lb.close(); });
  lb.addEventListener('click', function(e){ if(e.target === lb) lb.close(); });
  lb.addEventListener('close', function(){ if(last) last.focus(); });

  /* contact links — only wired when real values are supplied in config.js */
  function wire(id, href, ext){
    var a = document.getElementById(id); if(!a || !href) return;
    a.href = href; if(ext){ a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  }
  if(C.phone) wire('c-phone', 'tel:' + C.phone.replace(/\s/g,''));
  if(C.whatsapp) wire('c-wa', 'https://wa.me/' + C.whatsapp.replace(/\D/g,''), true);
  if(C.email) wire('c-mail', 'mailto:' + C.email);
  if(C.linkedin) wire('c-in', C.linkedin, true);

  /* form */
  var form = $('#enquiry-form'), status = $('#form-status');
  var rules = {
    'f-name': function(v){ return v.trim().length > 1 ? '' : 'Please enter your name.'; },
    'f-email': function(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.'; },
    'f-co':   function(v){ return v.trim() ? '' : 'Please enter your company or business name.'; },
    'f-svc':  function(v){ return v ? '' : 'Please choose a service.'; },
    'f-msg':  function(v){ return v.trim().length > 4 ? '' : 'Please add a short message.'; }
  };
  var errId = {'f-name':'e-name','f-email':'e-email','f-co':'e-co','f-svc':'e-svc','f-msg':'e-msg'};
  function check(id){
    var el = document.getElementById(id), msg = rules[id](el.value), box = el.closest('.field');
    document.getElementById(errId[id]).textContent = msg;
    box.classList.toggle('bad', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  Object.keys(rules).forEach(function(id){
    var el = document.getElementById(id);
    el.addEventListener('blur', function(){ check(id); });
    el.addEventListener('input', function(){ if(el.closest('.field').classList.contains('bad')) check(id); });
  });
  function say(cls, txt){ status.className = 'form__status ' + cls; status.textContent = txt; }
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var bad = Object.keys(rules).filter(function(id){ return !check(id); });
    if(bad.length){ document.getElementById(bad[0]).focus(); say('', ''); return; }
    var data = {
      name: $('#f-name').value, email: $('#f-email').value, company: $('#f-co').value,
      service: $('#f-svc').value, message: $('#f-msg').value
    };
    var thanks = 'Thank you! Your enquiry has been sent — I will get back to you soon.';
    if(C.formEndpoint){
      say('', 'Sending…');
      fetch(C.formEndpoint, {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify(data)})
        .then(function(r){ if(!r.ok) throw 0; form.reset(); say('ok', thanks); })
        .catch(function(){ say('warn', 'Sorry, something went wrong. Please try again or use the contact icons above.'); });
    } else if(C.email){
      var body = 'Name: '+data.name+'\nEmail: '+data.email+'\nCompany: '+data.company+'\nService: '+data.service+'\n\n'+data.message;
      window.location.href = 'mailto:'+C.email+'?subject='+encodeURIComponent('Project enquiry – '+data.service)+'&body='+encodeURIComponent(body);
      say('ok', 'Thank you! Your email app has opened with your enquiry — just press send.');
    } else {
      say('warn', 'Form validated, but no delivery method is connected yet (add formEndpoint or email in assets/js/config.js).');
    }
  });
})();
