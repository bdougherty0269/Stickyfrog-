import {withTemporaryHold} from '../temporary-hold.mjs';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5';
import { createClient } from 'npm:@supabase/supabase-js@2';

const project = 'stickyfrog-official';

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': 'https://bdougherty0269.github.io',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers });

const handler = async (req:Request) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { headers });

  if (req.method !== 'POST')
    return reply({ error: 'Method not allowed' }, 405);

  let uid: string;
  const token = req.headers.get('Authorization') || '';

  try {
    if (!token.startsWith('Bearer ')) throw Error();

    const { payload } = await jwtVerify(
      token.slice(7), keys, {
        issuer: `https://securetoken.google.com/${project}`,
        audience: project,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'iat', 'sub']
      }
    );

    if (!payload.sub) throw Error();
    uid = payload.sub;

  } catch {
    return reply({ verified: false }, 401);
  }

  const params = new URL(req.url).searchParams;
  const action = params.get('action');
  if (!action) return reply({ verified: true });
  if (['gallery','photo','moderate','remove'].includes(action)) {
    try {
      const member = await fetch(
        `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/members/${encodeURIComponent(uid)}`,
        { headers: { Authorization: token } }
      );
      if (!member.ok) return reply({ error: 'Owner membership verification failed' }, 403);
      const fields = (await member.json()).fields || {};
      if (fields.role?.stringValue !== 'owner')
        return reply({ error: 'Owner access required' }, 403);
      const url = Deno.env.get('SUPABASE_URL');
      const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!url || !key) return reply({ error: 'Server configuration missing' }, 500);
      const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      if (action === 'gallery') {
        const { data, error } = await db.from('frogography_photos').select('*').order('created_at', { ascending: false }).limit(100);
        if (error) throw error;
        return reply({ photos: data });
      }
      const photoId = params.get('id') || '';
      if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(photoId)) return reply({ error: 'Invalid photo id' }, 400);
      const { data: row, error: rowError } = await db.from('frogography_photos').select('*').eq('id', photoId).single();
      if (rowError || !row) return reply({ error: 'Photo not found' }, 404);
      if (action === 'photo') {
        const { data, error } = await db.storage.from('frogography').download(row.file_path);
        if (error || !data) return reply({ error: 'Photo file unavailable' }, 404);
        return new Response(data, { headers: { ...headers, 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } });
      }
      if (action === 'moderate') {
        const body = await req.json().catch(() => null);
        if (!body || typeof body !== 'object' || !['approved','protected'].includes(body.field) || typeof body.value !== 'boolean')
          return reply({ error: 'Invalid moderation request' }, 400);
        const { data, error } = await db.from('frogography_photos').update({ [body.field]: body.value }).eq('id', photoId).select('id');
        if (error || !data?.length) return reply({ error: 'Moderation failed' }, 500);
        return reply({ updated: true });
      }
      if (row.protected) return reply({ error: 'Protected photos cannot be deleted' }, 403);
      const { error: storageError } = await db.storage.from('frogography').remove([row.file_path]);
      if (storageError) return reply({ error: 'Storage deletion failed' }, 500);
      const { error: deleteError } = await db.from('frogography_photos').delete().eq('id', photoId);
      if (deleteError) return reply({ error: 'Photo record deletion failed' }, 500);
      return reply({ deleted: true });
    } catch (e) {
      console.error('Owner gallery handler', e instanceof Error ? e.message : 'Unknown error');
      return reply({ error: 'Owner gallery operation failed' }, 500);
    }
  }
  if (action !== 'upload') return reply({ error: 'Unknown action' }, 400);

  try {
    const member = await fetch(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/members/${encodeURIComponent(uid)}`,
      { headers: { Authorization: token } }
    );

    if (!member.ok)
      return reply({ error: 'Membership could not be verified' }, 403);

    const fields = (await member.json()).fields || {};

    if (!['free', 'vip', 'band', 'owner'].includes(fields.role?.stringValue))
      return reply({ error: 'Membership does not allow uploads' }, 403);

    const length = Number(req.headers.get('content-length') || 0);

    if (length > 1100000)
      return reply({ error: 'Upload too large' }, 413);

    if (req.headers.get('content-type')?.split(';')[0] !== 'image/jpeg')
      return reply({ error: 'JPEG required' }, 415);

    const reader = req.body?.getReader();

    if (!reader)
      return reply({ error: 'Missing image' }, 400);

    const chunks: Uint8Array[] = [];
    let size = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.length;

      if (size > 1000000) {
        await reader.cancel();
        return reply({ error: 'Upload too large' }, 413);
      }

      chunks.push(value);
    }

    const bytes = new Uint8Array(size);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }

    if (
      size < 4 ||
      bytes[0] !== 255 ||
      bytes[1] !== 216 ||
      bytes[size - 2] !== 255 ||
      bytes[size - 1] !== 217
    )
      return reply({ error: 'Invalid JPEG' }, 400);

    const description =
      new URL(req.url).searchParams.get('description') || '';

    if (description.length > 500)
      return reply({ error: 'Description too long' }, 400);

    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!url || !key)
      return reply({ error: 'Server configuration missing' }, 500);

    const db = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const path = uid + '/' + crypto.randomUUID() + '.jpg';

    const upload = await db.storage
      .from('frogography')
      .upload(path, bytes, {
        contentType: 'image/jpeg',
        upsert: false
      });

    if (upload.error) {
      console.error('Storage upload', upload.error.message);
      return reply({ error: 'Storage upload failed' }, 500);
    }

    const row = await db.from('frogography_photos').insert({
      uploader_uid: uid,
      uploader_name: fields.displayName?.stringValue || 'Frog fan',
      description,
      file_path: path,
      approved: false,
      protected: false
    });

    if (row.error) {
      const cleanup = await db.storage
        .from('frogography')
        .remove([path]);

      console.error(
        'Metadata insert',
        row.error.message,
        'cleanup',
        cleanup.error?.message
      );

      return reply({ error: 'Photo metadata save failed' }, 500);
    }

    return reply({ submitted: true });

  } catch (e) {
    console.error(
      'Upload handler',
      e instanceof Error ? e.message : 'Unknown error'
    );

    return reply({ error: 'Upload processing failed' }, 500);
  }
};
async function verifyHoldOwner(authorization:string) {
  try {
    if(!authorization.startsWith('Bearer '))return false;
    const {payload}=await jwtVerify(authorization.slice(7),keys,{issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],requiredClaims:['exp','iat','sub']});
    if(payload.sub!=='2V2DxbSincUBocSmgZHndQIHXd82')return false;
    const r=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/members/'+payload.sub,{headers:{Authorization:authorization},signal:AbortSignal.timeout(10000)});
    return r.ok&&(await r.json()).fields?.role?.stringValue==='owner';
  }catch{return false;}
}
Deno.serve(withTemporaryHold(handler,verifyHoldOwner));
