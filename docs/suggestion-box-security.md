# Suggestion Box security contract

Do not enable submissions or merge the feature until the published Firestore rules and emulator tests pass. Preserve all existing rules. The following is a proposed fragment inside the existing /databases/{database}/documents match; it assumes the existing isOwner() helper is verified. Check for overlapping permissive matches, since Firestore allows access if any matching rule allows it.

```firestore
// Insert inside match /databases/{database}/documents.
// Replace existing suggestions match; preserve all unrelated rules.
match /suggestions/{suggestionId} {
  function cooldownPath() {
    return /databases/$(database)/documents/suggestionCooldowns/$(request.auth.uid);
  }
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
    && getAfter(cooldownPath()).data.lastSubmittedAt == request.time
    && getAfter(cooldownPath()).data.suggestionId == suggestionId
    && (!exists(cooldownPath()) ||
      get(cooldownPath()).data.lastSubmittedAt + duration.value(60,'s') <= request.time);
}
match /suggestionCooldowns/{uid} {
  function validCooldown() {
    let d = request.resource.data;
    let p = /databases/$(database)/documents/suggestions/$(d.suggestionId);
    return request.auth != null && request.auth.uid == uid
      && d.keys().hasAll(['lastSubmittedAt','suggestionId'])
      && d.keys().hasOnly(['lastSubmittedAt','suggestionId'])
      && d.lastSubmittedAt == request.time
      && d.suggestionId is string
      && d.suggestionId.matches('^[A-Za-z0-9]{20}$')
      && !exists(p)
      && getAfter(p).data.uid == uid
      && getAfter(p).data.createdAt == request.time;
  }
  allow get: if request.auth != null && request.auth.uid == uid;
  allow list, delete: if false;
  allow create: if validCooldown();
  allow update: if validCooldown()
    && resource.data.lastSubmittedAt + duration.value(60,'s') <= request.time;
}
```

Client contract (implemented behind disabled submission gate): use a Firestore writeBatch with a new auto-ID suggestion and a set on suggestionCooldowns/{uid}, both timestamps set with serverTimestamp(). No client read of the limiter is necessary. Trim message before submission. Keep submit disabled during the request. Report permission failures without claiming success. Use updateDoc for owner status updates rather than an upsert.

Required tests: anonymous create denied; valid signed-in atomic submission succeeds; standalone create and limiter write denied; two suggestions in one batch denied; repeat within 60 seconds denied; repeat after cooldown allowed; forged UID, status, timestamp, category, extra fields and oversized message denied; fan read/list/update/delete denied including own submissions; owner list/status update/delete allowed; existing app regression tests. Per-account cooldown is not comprehensive bot protection; multiple accounts can evade it. Consider Firebase App Check separately if needed.

This is a proposed, untested rules fragment, not a published ruleset. No paid service is required for this design within applicable Firestore free quotas.
)
      && !exists(p)
      && getAfter(p).data.uid == uid
      && getAfter(p).data.createdAt == request.time;
  }
  allow get: if request.auth != null && request.auth.uid == uid;
  allow list, delete: if false;
  allow create: if validCooldown();
  allow update: if validCooldown()
    && resource.data.lastSubmittedAt + duration.value(60,'s') <= request.time;
}
)
      && !exists(p)
      && getAfter(p).data.uid == uid
      && getAfter(p).data.createdAt == request.time;
  }
  allow get: if request.auth != null && request.auth.uid == uid;
  allow list, delete: if false;
  allow create: if validCooldown();
  allow update: if validCooldown()
    && resource.data.lastSubmittedAt + duration.value(60,'s') <= request.time;
}
```

Client contract (implemented behind disabled submission gate): use a Firestore writeBatch with a new auto-ID suggestion and a set on suggestionCooldowns/{uid}, both timestamps set with serverTimestamp(). No client read of the limiter is necessary. Trim message before submission. Keep submit disabled during the request. Report permission failures without claiming success. Use updateDoc for owner status updates rather than an upsert.

Required tests: anonymous create denied; valid signed-in atomic submission succeeds; standalone create and limiter write denied; two suggestions in one batch denied; repeat within 60 seconds denied; repeat after cooldown allowed; forged UID, status, timestamp, category, extra fields and oversized message denied; fan read/list/update/delete denied including own submissions; owner list/status update/delete allowed; existing app regression tests. Per-account cooldown is not comprehensive bot protection; multiple accounts can evade it. Consider Firebase App Check separately if needed.

This is a proposed, untested rules fragment, not a published ruleset. No paid service is required for this design within applicable Firestore free quotas.
