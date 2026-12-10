export const HOLD_MESSAGE = 'Stickyfrog is temporarily on hold while reorganizing, not disbanding.';
// The existing owner verifier checks a Firebase signature, exact UID and membership.
export function withTemporaryHold(handler, verifyOwner) {
  return async request => {
    if (request.method === 'OPTIONS') return handler(request);
    let owner = false;
    try { owner = await verifyOwner(request.headers.get('authorization') || '') === true; } catch {}
    if (owner) return handler(request);
    return new Response(JSON.stringify({on_hold:true,error:HOLD_MESSAGE}), {
      status:503,
      headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'https://bdougherty0269.github.io','Vary':'Origin'}
    });
  };
}
