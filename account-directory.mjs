export function mergeAccounts(members, accounts, ownerId) {
  const rows = new Map();
  for (const record of accounts) rows.set(record.id, {uid: record.id, account: record.data, member: null});
  for (const record of members) {
    const row = rows.get(record.id) || {uid: record.id, account: null};
    rows.set(record.id, {...row, member: record.data});
  }
  return [...rows.values()].map(row => ({
    ...row,
    name: row.uid === ownerId ? 'Stickyfrog' : row.member?.displayName || row.account?.displayName || row.account?.email || row.uid,
    role: row.member ? row.member.role : 'free',
  })).sort((a, b) => a.uid === ownerId ? -1 : b.uid === ownerId ? 1 : a.name.localeCompare(b.name));
}

// This directory holds identity details only; it never writes membership roles.
export async function syncAccount(user, read, write, timestamp) {
  if (!user?.uid || !user.email) return;
  const value = {email: user.email, emailVerified: user.emailVerified === true, displayName: String(user.displayName || '').slice(0, 80)};
  const previous = await read(user.uid);
  if (previous && Object.entries(value).every(([key, val]) => previous[key] === val)) return;
  await write(user.uid, {...value, updatedAt: timestamp()});
}

export function drawAccounts(target, rows, {ownerId, authorized, edit}) {
  const doc = target.ownerDocument;
  target.replaceChildren();
  const label = doc.createElement('label');
  label.textContent = 'Find an account by email, name or account ID';
  const search = doc.createElement('input');
  search.className = 'field'; search.type = 'search'; search.autocomplete = 'off';
  label.append(search);
  const count = doc.createElement('p'), list = doc.createElement('div');
  count.setAttribute('role', 'status');
  target.append(label, count, list);
  function draw() {
    if (!authorized() || !target.isConnected) return;
    const term = search.value.trim().toLowerCase();
    const shown = rows.filter(row => [row.name, row.uid, row.account?.email].some(value => String(value || '').toLowerCase().includes(term)));
    count.textContent = `${shown.length} of ${rows.length} account(s)`;
    list.replaceChildren();
    for (const row of shown) {
      const card = doc.createElement('div'); card.className = 'panel';
      const title = doc.createElement('strong'); title.textContent = row.name;
      const detail = doc.createElement('p');
      detail.textContent = 'Access: ' + ({owner: 'Administrator', free: 'Free Fan', vip: 'VIP', band: 'Band Member', revoked: 'Revoked'}[row.role] || 'No access') + ' | Account ID: ' + row.uid;
      card.append(title, detail);
      if (row.account?.email) {
        const email = doc.createElement('p');
        email.textContent = row.account.email + (row.account.emailVerified ? '' : ' (email not verified)');
        card.append(email);
      }
      if (row.uid !== ownerId) {
        const button = doc.createElement('button'); button.type = 'button'; button.textContent = 'Edit membership';
        button.onclick = () => {if (authorized()) edit(row);};
        card.append(button);
      }
      list.append(card);
    }
    if (!shown.length) {
      const empty = doc.createElement('p');
      empty.textContent = term ? 'No matching account. If they registered before this update, have them sign in once, then refresh this list.' : 'No accounts yet. Accounts appear when they sign in.';
      list.append(empty);
    }
  }
  search.addEventListener('input', draw);
  draw();
}
