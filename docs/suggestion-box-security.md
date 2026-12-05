# Suggestion Box security contract

Do not enable submissions or merge the feature until the published Firestore rules and emulator tests pass. Preserve all existing rules. The following is a proposed fragment inside the existing /databases/{database}/documents match; it assumes the existing isOwner() helper is verified. Check for overlapping permissive matches, since Firestore allows access if any matching rule allows it.

```firestore
match /suggestions/{id} {
  allow read, delete: if isOwner();
  allow update: if isOwner()
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status'])
    && request.resource.data.status in ['new','reviewed','saved'];
  allow create: if request.auth != null
    && request.resource.data.keys().hasAll(['uid','category','message','createdAt','status'])
    && request.resource.data.keys().hasOnly(['uid','category','message','createdAt','status'])
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.category in ['App features','Music and song requests','Shows and events','Merchandise','VIP and rewards','Report a problem','Other']
    && request.resource.data.message is string
    && request.resource.data.message.size() > 0
    && request.resource.data.message.size() <= 1000
    && request.resource.data.createdAt == request.time
    && request.resource.data.status == 'new'
    && getAfter(/databases/$(database)/documents/suggestionLimits/$(request.auth.uid)).data.lastAt == request.time
    && getAfter(/databases/$(database)/documents/suggestionLimits/$(request.auth.uid)).data.suggestionId == id;
}
match /suggestionLimits/{uid} {
  function validLimit() {
    return request.auth != null && request.auth.uid == uid
      && request.resource.data.keys().hasAll(['lastAt','suggestionId'])
      && request.resource.data.keys().hasOnly(['lastAt','suggestionId'])
      && request.resource.data.lastAt == request.time
      && request.resource.data.suggestionId is string
      && request.resource.data.suggestionId.matches('^[A-Za-z0-9]{20}$')
      && !exists(/databases/$(database)/documents/suggestions/$(request.resource.data.suggestionId))
      && getAfter(/databases/$(database)/documents/suggestions/$(request.resource.data.suggestionId)).data.uid == uid
      && getAfter(/databases/$(database)/documents/suggestions/$(request.resource.data.suggestionId)).data.createdAt == request.time;
  }
  allow create: if validLimit();
  allow update: if validLimit() && request.time >= resource.data.lastAt + duration.value(60,'s');
  allow read, delete: if false;
}
```

Client contract: use a Firestore writeBatch with a new auto-ID suggestion and a set on suggestionLimits/{uid}, both timestamps set with serverTimestamp(). No client read of the limiter is necessary. Trim message before submission. Keep submit disabled during the request. Report permission failures without claiming success. Use updateDoc for owner status updates rather than an upsert.

Required tests: anonymous create denied; valid signed-in atomic submission succeeds; standalone create and limiter write denied; two suggestions in one batch denied; repeat within 60 seconds denied; repeat after cooldown allowed; forged UID, status, timestamp, category, extra fields and oversized message denied; fan read/list/update/delete denied including own submissions; owner list/status update/delete allowed; existing app regression tests. Per-account cooldown is not comprehensive bot protection; multiple accounts can evade it. Consider Firebase App Check separately if needed.

This is a proposed, untested rules fragment, not a published ruleset. No paid service is required for this design within applicable Firestore free quotas.
