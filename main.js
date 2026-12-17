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
  if (!form || !status) return;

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
    fields.forEach(function (field) {
      if (!check(field) && !firstInvalid) firstInvalid = field.input;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    submitted = true;
    button.disabled = true;
    window.dataLayer.push({ event: 'generate_lead', plan: 'starter' });

    var name = fields[0].input.value.trim();
    form.hidden = true;
    status.textContent = 'Thanks, ' + name + '! You are on the list. We will email your install link soon.';
    status.focus();
  });
})();
