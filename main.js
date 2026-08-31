/**
 * Freight Trans Logistics — shared front-end script
 * Loaded on every page with <script src="main.js" defer></script>
 *
 *  1. Mobile navigation (open/close, scroll lock, escape key)
 *  2. Navbar scroll state
 *  3. Fleet carousel (services.html — Road Freight & Distribution)
 *  4. Contact form submission (contact.html)
 */
(function () {
  'use strict';

  /* ─────────────────────────────────────────────────────────────
     1 & 2 — Navigation
     ───────────────────────────────────────────────────────────── */
  var navbar    = document.getElementById('navbar');
  var hamburger = document.getElementById('hamburger');
  var navMenu   = document.getElementById('navMenu');
  var overlay   = document.getElementById('navOverlay');
  var closeBtn  = document.getElementById('navClose');
  var scrollY   = 0;

  function lockScroll() {
    scrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top      = '-' + scrollY + 'px';
    document.body.style.width    = '100%';
  }

  function unlockScroll() {
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top      = '';
    document.body.style.width    = '';
    window.scrollTo(0, scrollY);
  }

  function openMenu() {
    navMenu.classList.add('open');
    overlay.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    overlay.setAttribute('aria-hidden', 'false');
    lockScroll();
  }

  function closeMenu() {
    if (!navMenu || !navMenu.classList.contains('open')) return;
    navMenu.classList.remove('open');
    overlay.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    overlay.setAttribute('aria-hidden', 'true');
    unlockScroll();
  }

  if (hamburger && navMenu && overlay) {
    hamburger.addEventListener('click', function () {
      navMenu.classList.contains('open') ? closeMenu() : openMenu();
    });
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    overlay.addEventListener('click', closeMenu);

    navMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  if (navbar) {
    var onScroll = function () {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ─────────────────────────────────────────────────────────────
     3 — Fleet carousel
     Markup contract:
       .carousel > .carousel__track > .carousel__slide (n)
                 + .carousel__nav[data-dir]  (prev / next buttons)
                 + .carousel__dots > button (n)
     ───────────────────────────────────────────────────────────── */
  document.querySelectorAll('.carousel').forEach(function (root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.carousel__slide'));
    if (slides.length < 2) return;

    var dots     = Array.prototype.slice.call(root.querySelectorAll('.carousel__dots button'));
    var prevBtn  = root.querySelector('.carousel__nav[data-dir="prev"]');
    var nextBtn  = root.querySelector('.carousel__nav[data-dir="next"]');
    var live     = root.querySelector('.carousel__status');
    var delay    = parseInt(root.dataset.interval || '5000', 10);
    var index    = 0;
    var timer    = null;

    var reduceMotion = window.matchMedia &&
                       window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function show(next, announce) {
      index = (next + slides.length) % slides.length;

      slides.forEach(function (s, i) {
        var active = i === index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', active ? 'false' : 'true');
        // Lazily promote the next image so it is decoded before it is shown
        var img = s.querySelector('img');
        if (img && active) img.loading = 'eager';
      });

      dots.forEach(function (d, i) {
        var active = i === index;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', active ? 'true' : 'false');
        d.tabIndex = active ? 0 : -1;
      });

      if (live && announce) {
        live.textContent = 'Image ' + (index + 1) + ' of ' + slides.length;
      }
    }

    function start() {
      if (reduceMotion) return;
      stop();
      timer = setInterval(function () { show(index + 1, false); }, delay);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function goto(next) {
      show(next, true);
      start();               // restart the clock after any manual interaction
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goto(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goto(index + 1); });

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { goto(i); });
    });

    // Keyboard support
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); goto(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goto(index + 1); }
    });

    // Pause on hover / focus so people can actually look at a photo
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin',  stop);
    root.addEventListener('focusout', start);

    // Don't animate in a background tab
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });

    // Touch swipe
    var touchX = null;
    root.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX;
      stop();
    }, { passive: true });

    root.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 45) goto(index + (dx < 0 ? 1 : -1));
      else start();
      touchX = null;
    }, { passive: true });

    show(0, false);
    start();
  });

  /* ─────────────────────────────────────────────────────────────
     4 — Contact form
     ───────────────────────────────────────────────────────────── */
  var form = document.getElementById('contactForm');
  if (form) {
    var submitBtn   = form.querySelector('button[type="submit"]');
    var btnMarkup   = submitBtn ? submitBtn.innerHTML : '';
    var errorBox    = document.getElementById('formError');
    var successBox  = document.getElementById('formSuccess');

    function showError(msg) {
      if (!errorBox) { window.alert(msg); return; }
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
    }

    function clearError() {
      if (errorBox) errorBox.style.display = 'none';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearError();

      var val = function (id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
      };

      var payload = {
        firstName: val('firstName'),
        lastName:  val('lastName'),
        email:     val('email'),
        phone:     val('phone'),
        company:   val('company'),
        service:   val('service'),
        message:   val('message'),
        website:   val('website')     // honeypot — must stay empty
      };

      if (!payload.firstName || !payload.email || !payload.message) {
        showError('Please complete all required fields marked with an asterisk.');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        showError('Please enter a valid email address.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending\u2026';
      }

      fetch('/api/contact', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok && data.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) throw new Error((result.data && result.data.error) || 'Request failed');
          form.style.display = 'none';
          if (successBox) {
            successBox.style.display = 'block';
            successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
            successBox.focus && successBox.focus();
          }
        })
        .catch(function () {
          showError(
            'Sorry, we could not send your message just now. ' +
            'Please email operations@freighttrans.co.za or call 086 001 8017.'
          );
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = btnMarkup;   // restores the label *and* the arrow icon
          }
        });
    });
  }

  /* ─────────────────────────────────────────────────────────────
     5 — Footer copyright year
     ───────────────────────────────────────────────────────────── */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
