(function () {
  'use strict';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /** @returns {string} error message, or '' when valid */
  function validateName(value) {
    return value.trim() ? '' : 'Enter your name.';
  }

  /** @returns {string} error message, or '' when valid */
  function validateEmail(value) {
    var v = value.trim();
    if (!v) return 'Enter your email address.';
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@example.com.';
  }

  var form = document.getElementById('signup-form');
  var status = document.getElementById('form-status');
  var errorsLive = document.getElementById('form-errors');
  if (!form || !status || !errorsLive) return;

  // Errors are announced through an assertive live region, so screen reader
  // users hear them even when focus does not move (e.g. Enter in the field
  // that is already the first invalid one). Cleared first so a repeat is re-read.
  var announceTimer;
  function announce(message) {
    clearTimeout(announceTimer);
    errorsLive.textContent = '';
    if (message) announceTimer = setTimeout(function () { errorsLive.textContent = message; }, 100);
  }

  var fields = [
    { input: document.getElementById('name'), error: document.getElementById('name-error'), validate: validateName },
    { input: document.getElementById('email'), error: document.getElementById('email-error'), validate: validateEmail }
  ];
  var attempted = false;
  var submitted = false;
  // While the submit button is being pressed, skip blur validation: hiding an
  // error would shift the button between mousedown and mouseup and swallow the
  // click. The submit handler validates every field anyway.
  var pressingSubmit = false;
  var button = form.querySelector('button[type="submit"]');
  button.addEventListener('pointerdown', function () { pressingSubmit = true; });
  form.addEventListener('focusin', function (event) {
    if (event.target !== button) pressingSubmit = false;
  });
  // If the press ends without a submit (dragged away, touch scroll, right click),
  // clear the flag after any pending click/submit has run and re-check the
  // fields whose blur check was skipped.
  function endPress() {
    setTimeout(function () {
      if (!pressingSubmit) return;
      pressingSubmit = false;
      if (!attempted || submitted) return;
      fields.forEach(function (field) {
        if (field.input !== document.activeElement) check(field);
      });
    }, 0);
  }
  document.addEventListener('pointerup', endPress);
  document.addEventListener('pointercancel', endPress);

  function check(field) {
    var message = field.validate(field.input.value);
    field.error.textContent = message;
    field.error.hidden = !message;
    field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  fields.forEach(function (field) {
    field.input.addEventListener('blur', function () {
      if (attempted && !submitted && !pressingSubmit) check(field);
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    pressingSubmit = false;
    if (submitted) return;
    attempted = true;

    var firstInvalid = null;
    var messages = [];
    fields.forEach(function (field) {
      if (!check(field)) {
        if (!firstInvalid) firstInvalid = field.input;
        messages.push(field.error.textContent);
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      announce(messages.join(' '));
      return;
    }
    announce('');

    submitted = true;
    button.disabled = true;
    window.dataLayer.push({ event: 'generate_lead', plan: 'starter' });

    var name = fields[0].input.value.trim();
    form.hidden = true;
    status.textContent = 'Thanks, ' + name + '! You are on the list. We will email your install link soon.';
    status.focus();
  });
})();
