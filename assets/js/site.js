/* Riad Anbar — behaviour: reveal on scroll, gallery lightbox, enquiry form. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- reveal on scroll ---------- */
  var targets = document.querySelectorAll(
    '.intro > *, .section-head > *, .house-text > *, .house-figure, .specs > div, ' +
    '.quote-band p, .room, .rooms-foot, .g-item, .wide-open, ' +
    '.table-text > *, .table-media figure, .medina-text > *, .medina-figure, .walks > div, ' +
    '.enquire-text > *, .form > *, .footer-top > *, .footer-mark'
  );

  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    targets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (Math.min(i % 4, 3) * 60) + 'ms';
      io.observe(el);
    });
  }

  /* ---------- lightbox ---------- */
  var dialog = document.getElementById('lightbox');
  var dialogImg = dialog ? dialog.querySelector('img') : null;
  var dialogCap = dialog ? dialog.querySelector('.lightbox-cap') : null;

  if (dialog && dialogImg && typeof dialog.showModal === 'function') {
    document.querySelectorAll('.g-item button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        dialogImg.src = btn.getAttribute('data-full');
        dialogImg.alt = btn.querySelector('img') ? btn.querySelector('img').alt : '';
        dialogCap.textContent = btn.getAttribute('data-cap') || '';
        dialog.showModal();
      });
    });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog || event.target.classList.contains('lightbox-close')) {
        dialog.close();
      }
    });

    dialog.addEventListener('close', function () {
      dialogImg.removeAttribute('src');
    });
  }

  /* ---------- enquiry form ---------- */
  var form = document.querySelector('.form');
  var done = document.querySelector('.form-done');
  var error = document.querySelector('.form-error');

  if (form && done) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = form.querySelector('#name');
      var email = form.querySelector('#email');
      var arrival = form.querySelector('#arrival');
      var ok = name.value.trim().length > 1 &&
               /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) &&
               arrival.value !== '';

      if (!ok) {
        if (error) error.hidden = false;
        (!name.value.trim() ? name : (!email.value.trim() ? email : arrival)).focus();
        return;
      }
      if (error) error.hidden = true;

      var slot = done.querySelector('.form-done-email');
      if (slot) slot.textContent = email.value.trim();

      var intro = document.querySelector('.enquire-text');
      if (intro) intro.hidden = true;
      form.hidden = true;
      done.hidden = false;
      done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });

    form.addEventListener('input', function () {
      if (error && !error.hidden) error.hidden = true;
    });
  }
})();
