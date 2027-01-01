/**
 * Claim Hive — Access Request & Seats_200 Pipeline Handler ("request-form.js")
 * Single-dispatch integration to Google Sheets (Seats_200 tab).
 */

const LIVE_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbydY_KWnckEh27uF5g5_v_rjwBL6b6DhMXjHlNjY__RzmQ-06UKErkkZBpcl2k69fvRkQ/exec';

// Shared email format. Keep byte-identical with google_apps_script.js and js/site.js.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Submission lock & deduplication cache
let isSubmitting = false;
let lastSubmittedSignature = '';
let lastSubmittedTime = 0;
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Send the request to Google Sheets with EXACTLY ONE request and report
 * whether the browser could send it.
 * Resolves when the fetch completes without a network error. The endpoint is
 * called with mode: 'no-cors', so the response is opaque and its status
 * cannot be read; a resolved fetch means the request left the browser, not
 * that the Sheet stored it.
 * Rejects on a network error, after 15 seconds without a response, or when
 * fetch is unavailable.
 */
function dispatchToGoogleSheets(payload) {
  const signature = `${payload.Email || ''}_${payload.Shop || ''}`.toLowerCase();
  const now = Date.now();

  // Deduplication guard: ignore duplicate submissions within 30 seconds
  if (signature && signature === lastSubmittedSignature && (now - lastSubmittedTime < 30000)) {
    console.warn('[Claim Hive] Duplicate submission suppressed locally.');
    return Promise.resolve();
  }

  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('fetch unavailable'));
  }

  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('Request timed out');
      err.name = 'TimeoutError';
      reject(err);
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
  });

  const request = fetch(LIVE_WEBHOOK_URL, {
    method: 'POST',
    mode: 'no-cors',
    cache: 'no-cache',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    signal: controller.signal
  });

  return Promise.race([request, timeout]).then(() => {
    lastSubmittedSignature = signature;
    lastSubmittedTime = now;
  }).finally(() => {
    clearTimeout(timer);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('claim-hive-request-form');
  const formContainer = document.getElementById('request-form-container');
  const successContainer = document.getElementById('request-success-container');
  const urlParams = new URLSearchParams(window.location.search);

  // If redirected from "Log in" button (?view=login)
  if (urlParams.get('view') === 'login') {
    const loginNotice = document.getElementById('login-portal-notice');
    if (loginNotice) {
      loginNotice.style.display = 'block';
    }
  }

  if (!form) return;
  let failedBackup = null;

  // Form Submission Handler
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (isSubmitting) {
      console.warn('[Claim Hive] Form is already submitting. Duplicate click prevented.');
      return;
    }

    // Check Honeypot spam trap
    const honeypot = document.getElementById('hp_website_url');
    if (honeypot && honeypot.value.trim() !== '') {
      showSuccessScreen({ FullName: 'Adjuster' });
      return;
    }

    // Extract form values
    const fullName = (document.getElementById('fullName')?.value || '').trim() || 'ClaimHive Member';
    const firmName = (document.getElementById('firmName')?.value || '').trim() || 'Independent';
    const workEmail = (document.getElementById('workEmail')?.value || '').trim();
    const phone = (document.getElementById('phone')?.value || '').trim();
    const licenseStates = (document.getElementById('licenseStates')?.value || '').trim() || 'All Licensed States';
    const seatsNeeded = parseInt(document.getElementById('seatsNeeded')?.value, 10) || 1;
    const currentStack = document.getElementById('currentStack')?.value || 'Not Specified';
    const openFiles = document.getElementById('openFiles')?.value || 'Not Specified';
    const cohort = document.getElementById('cohort').value;
    let referral = (document.getElementById('referral')?.value || '').trim();
    if (!referral) { try { referral = localStorage.getItem('claimhive_ref') || ''; } catch(e) {} }
    // Referral may come from localStorage / ?ref= — cap its length.
    referral = referral.slice(0, 200);

    // Validate email before locking the button.
    if (!EMAIL_RE.test(workEmail)) {
      const emailInput = document.getElementById('workEmail');
      if (emailInput) {
        emailInput.reportValidity();
        emailInput.focus();
      }
      return;
    }

    // Lock submission button immediately
    isSubmitting = true;
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn ? submitBtn.innerHTML : '';
    const errorBox = document.getElementById('request-send-error');
    if (errorBox) errorBox.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Securing your spot...</span>';
    }

    // Route Owner and Source according to Josh connection
    const mentionedJosh = /\bjosh\b/i.test(referral) || /\bjosh\b/i.test(firmName);
    const owner = mentionedJosh ? 'Josh' : 'Unassigned';
    const source = mentionedJosh ? 'Josh book' : 'Website - Waitlist';

    // Build tomorrow's date string formatted as M/D/YYYY
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextActionDate = `${tomorrow.getMonth() + 1}/${tomorrow.getDate()}/${tomorrow.getFullYear()}`;

    // Build formatted notes string
    const notesArray = [
      `Cohort: ${cohort}`,
      `States: ${licenseStates}`,
      `Current Stack: ${currentStack}`,
      `Active Files: ${openFiles}`
    ];
    if (referral) notesArray.push(`Referred by: ${referral}`);
    const notes = notesArray.join(' | ');

    // Payload strictly aligned to Seats_200 schema
    const payload = {
      Shop: `${firmName} (${fullName})`,
      POC: fullName,
      FullName: fullName,
      Firm: firmName,
      Email: workEmail.toLowerCase(),
      Phone: phone,
      Owner: owner,
      Stage: 'Named',
      Seats_hoped: seatsNeeded,
      Source: source,
      Next_action: 'Josh text',
      Next_action_date: nextActionDate,
      Notes: notes,
      LicenseStates: licenseStates,
      CurrentStack: currentStack,
      OpenFilesNow: openFiles,
      Cohort: cohort,
      Referral: referral,
      SubmittedAt: new Date().toISOString(),
      FormType: 'request',
      hp_website_url: (honeypot && honeypot.value) || ''
    };

    // Keep one local copy of the latest attempt for offline resilience.
    // A retry replaces the copy saved by the previous failed attempt.
    try {
      const localSubmissions = JSON.parse(localStorage.getItem('claim_hive_seats_200') || '[]');
      if (failedBackup) {
        const index = localSubmissions.findIndex(item =>
          item.SubmittedAt === failedBackup.SubmittedAt && item.Email === failedBackup.Email);
        if (index !== -1) localSubmissions.splice(index, 1);
      }
      localSubmissions.push(payload);
      localStorage.setItem('claim_hive_seats_200', JSON.stringify(localSubmissions));
      failedBackup = null;
    } catch (e) {}

    // Dispatch EXACTLY ONCE to Google Sheets Webhook.
    // Show the thank-you screen only after the send completes without a
    // network error; otherwise show the error message and let them retry.
    dispatchToGoogleSheets(payload).then(() => {
      failedBackup = null;
      showSuccessScreen(payload);

      // Record the conversion (GA4 & Clarity) only after the send completes.
      if (typeof window.trackClaimHiveEvent === 'function') {
        try {
          window.trackClaimHiveEvent('join_january', {
            firm_name: firmName,
            seats_hoped: seatsNeeded,
            cohort: cohort,
            owner: owner,
            referral_code: referral
          });
        } catch (e) {
          console.warn('[Claim Hive] Conversion event could not be recorded.');
        }
      }
    }).catch((err) => {
      failedBackup = payload;
      console.warn('[Claim Hive] Request could not be sent:', err && err.name);
      showSendError();
    }).finally(() => {
      isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = submitLabel;
      }
    });
  });

  function showSendError() {
    const box = document.getElementById('request-send-error');
    if (!box) return;
    box.hidden = false;
    box.focus();
  }

  function showSuccessScreen(data) {
    if (formContainer && successContainer) {
      formContainer.style.display = 'none';
      successContainer.style.display = 'block';

      const nameSlot = document.getElementById('success-user-name');
      if (nameSlot) nameSlot.textContent = data.FullName || 'Adjuster';

      const routingNote = document.getElementById('success-routing-note');
      if (routingNote) {
        routingNote.textContent = 'We review every request by hand.';
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
});
