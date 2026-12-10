-- Additive hold; existing policies, rows and private files remain intact.
create policy stickyfrog_temporary_hold on public.frogography_photos
as restrictive for all to anon, authenticated
using ((select auth.jwt()->>'iss')='https://securetoken.google.com/stickyfrog-official' and (select auth.jwt()->>'sub')='2V2DxbSincUBocSmgZHndQIHXd82')
with check ((select auth.jwt()->>'iss')='https://securetoken.google.com/stickyfrog-official' and (select auth.jwt()->>'sub')='2V2DxbSincUBocSmgZHndQIHXd82');
create policy stickyfrog_temporary_hold on storage.objects
as restrictive for all to anon, authenticated
using (bucket_id<>'frogography' or ((select auth.jwt()->>'iss')='https://securetoken.google.com/stickyfrog-official' and (select auth.jwt()->>'sub')='2V2DxbSincUBocSmgZHndQIHXd82'))
with check (bucket_id<>'frogography' or ((select auth.jwt()->>'iss')='https://securetoken.google.com/stickyfrog-official' and (select auth.jwt()->>'sub')='2V2DxbSincUBocSmgZHndQIHXd82'));
