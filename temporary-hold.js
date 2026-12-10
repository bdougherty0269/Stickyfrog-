// Reversible Stickyfrog public hold. Backend authorization enforces the same hold.
window.sfTemporaryHold = true;
window.sfHoldOwner = () => false;
window.sfRenderHold = function () {
  const paused = window.sfTemporaryHold && !window.sfHoldOwner();
  document.body.classList.toggle('sf-on-hold', paused);
  if (!paused) return false;
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  const main = document.getElementById('main');
  const login = ['login','admin'].includes(location.hash.slice(1));
  main.innerHTML = '<section class="panel" id="sfTemporaryHold"><p class="tag">STICKYFROG</p><h1>Temporarily on hold</h1><p>Stickyfrog is reorganizing, not disbanding.</p><p>The app and merchandise sales are temporarily paused until further notice. Thank you for your patience.</p><p>Existing memberships and records are being preserved.</p><button onclick="go(\'login\')">Owner access</button></section>' + (login ? '<section class="panel">' + (window.sfAccess?.('login') || '<p>Connecting to owner sign-in…</p>') + '</section>' : '');
  document.getElementById('nav').replaceChildren();
  return true;
};
