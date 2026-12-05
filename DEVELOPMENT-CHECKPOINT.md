# Stickyfrog development checkpoint — 2026-12-04

## Frogography
Verified live Supabase edge function `frogography-auth` version 2: validates Firebase JWT and membership for uploads; other actions return verified:true without gallery operations.
Verified default-branch index.html blob b07158a7c8b4ad095f62b4047afb7d984af2ea00: upload uses edge function, gallery reads and moderation patches still use direct REST.
Verified frogography_photos schema: id UUID, uploader_uid, uploader_name, file_path, description, created_at, approved, protected.

## Next actions
Inspect current owner identity check, storage policies and full gallery implementation. Add secure owner-only list, preview, approval, protection and removal routes, preserving upload and public approved-only access. Route frontend owner controls through these endpoints. Test unauthorized access, protected-photo behavior and authenticated owner workflow before declaring fixed. Preserve existing photos and other features; no paid services.

## Status
No application code or database changes made during this checkpoint. Live gallery remains unverified. Update this document after each meaningful change and record commit/deployment/test evidence.
