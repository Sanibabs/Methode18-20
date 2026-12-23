/**
 * Tunnel de vente - interactions
 * - Menu mobile
 * - Header scroll state
 * - Validation du formulaire de capture
 * - Stockage local du lead + redirection vers la page de confirmation
 */
(function () {
  'use strict';

  // ---------- Helpers ----------
  function $(id) {
    return document.getElementById(id);
  }

  function safeText(value) {
    return String(value || '').trim();
  }

  function isValidEmail(email) {
    // Validation volontairement simple et robuste côté client
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function getLeads() {
    try {
      var raw = localStorage.getItem('tunnel_leads');
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveLead(lead) {
    try {
      var leads = getLeads();
      leads.push(lead);
      localStorage.setItem('tunnel_leads', JSON.stringify(leads));
    } catch (e) {
      // Le stockage local peut être indisponible (navigation privée stricte, etc.)
      // On n'empêche pas la redirection pour autant.
    }
  }

  // ---------- Footer year ----------
  var yearEl = $('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ---------- Header scroll ----------
  var header = $('site-header');
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 10) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Mobile menu ----------
  var menuToggle = $('menu-toggle');
  var mobileNav = $('mobile-nav');

  function closeMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.classList.remove('active');
    mobileNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
  }

  function openMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.classList.add('active');
    mobileNav.classList.add('open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Fermer le menu');
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      var isOpen = mobileNav.classList.contains('open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Fermer le menu quand on clique sur un lien
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu();
      });
    });

    // Fermer au redimensionnement desktop
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) {
        closeMenu();
      }
    });

    // Fermer avec Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMenu();
      }
    });
  }

  // ---------- Smooth anchor focus (accessibilité) ----------
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      var target = document.querySelector(targetId);
      if (!target) return;

      // Laisser le scroll natif se faire, mais gérer le focus pour l'accessibilité
      // (utile quand la cible n'est pas naturellement focusable)
      setTimeout(function () {
        if (typeof target.focus === 'function') {
          var hadTabindex = target.hasAttribute('tabindex');
          if (!hadTabindex) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
          if (!hadTabindex) {
            target.addEventListener('blur', function handler() {
              target.removeAttribute('tabindex');
              target.removeEventListener('blur', handler);
            }, { once: true });
          }
        }
      }, 250);
    });
  });

  // ---------- Lead form ----------
  var form = $('lead-form');
  if (!form) return;

  var prenomInput = $('prenom');
  var emailInput = $('email');
  var telInput = $('telephone');
  var prenomError = $('err-prenom');
  var emailError = $('err-email');
  var feedback = $('form-feedback');
  var submitBtn = $('submit-btn');

  function showFieldError(input, errorEl, message) {
    if (errorEl) errorEl.textContent = message;
    if (input) {
      var field = input.closest('.field');
      if (field) {
        if (message) field.classList.add('has-error');
        else field.classList.remove('has-error');
      }
    }
  }

  function clearFeedback() {
    if (!feedback) return;
    feedback.textContent = '';
    feedback.className = 'form-feedback';
  }

  function setFeedback(message, type) {
    if (!feedback) return;
    feedback.textContent = message;
    feedback.className = 'form-feedback show ' + (type || '');
  }

  function validate() {
    var ok = true;
    var prenom = safeText(prenomInput ? prenomInput.value : '');
    var email = safeText(emailInput ? emailInput.value : '');

    if (!prenom) {
      showFieldError(prenomInput, prenomError, 'Veuillez indiquer votre prénom.');
      ok = false;
    } else if (prenom.length < 2) {
      showFieldError(prenomInput, prenomError, 'Le prénom semble trop court.');
      ok = false;
    } else {
      showFieldError(prenomInput, prenomError, '');
    }

    if (!email) {
      showFieldError(emailInput, emailError, 'Veuillez indiquer votre adresse e-mail.');
      ok = false;
    } else if (!isValidEmail(email)) {
      showFieldError(emailInput, emailError, 'Cette adresse e-mail ne semble pas valide.');
      ok = false;
    } else {
      showFieldError(emailInput, emailError, '');
    }

    return ok;
  }

  // Validation en direct douce (après première interaction)
  if (prenomInput) {
    prenomInput.addEventListener('input', function () {
      if (prenomError && prenomError.textContent) {
        var v = safeText(prenomInput.value);
        if (v.length >= 2) showFieldError(prenomInput, prenomError, '');
      }
    });
  }
  if (emailInput) {
    emailInput.addEventListener('input', function () {
      if (emailError && emailError.textContent) {
        var v = safeText(emailInput.value);
        if (isValidEmail(v)) showFieldError(emailInput, emailError, '');
      }
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearFeedback();

    if (!validate()) {
      setFeedback('Veuillez corriger les champs indiqués.', 'error');
      // Focus sur le premier champ en erreur
      var firstInvalid = form.querySelector('.has-error input');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    var lead = {
      prenom: safeText(prenomInput.value),
      email: safeText(emailInput.value),
      telephone: safeText(telInput ? telInput.value : ''),
      source: 'landing-tunnel-vente',
      createdAt: new Date().toISOString()
    };

    // État de chargement (léger, pour le ressenti)
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.querySelector('.btn-text').textContent = 'Inscription en cours...';
    }

    saveLead(lead);

    // Petite pause UX puis redirection vers la page de confirmation
    setTimeout(function () {
      var params = new URLSearchParams();
      params.set('prenom', lead.prenom);
      window.location.href = 'merci.html?' + params.toString();
    }, 450);
  });
})();
