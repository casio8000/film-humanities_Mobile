'use strict';

// One-time cleanup worker for the mistakenly uploaded FRAME ATLAS v14.33
// Service Worker in the film-humanities_Mobile repository.
// It does not cache or intercept requests and does not access localStorage or IndexedDB.
const LEGACY_FRAME_ATLAS_CACHE = 'fa3-v14-33-20261206-r15-editorial-shoot-asset-refresh';

self.addEventListener('install', function(event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function(event) {
  event.waitUntil((async function() {
    // This exact cache name belongs to the accidental FRAME ATLAS upload.
    // Do not clear other fa3-* caches: GitHub Pages projects share the same origin.
    await caches.delete(LEGACY_FRAME_ATLAS_CACHE);
    // The original film-humanities site had no sw.js at this path.
    // Remove this temporary cleanup registration after activation.
    await self.registration.unregister();
  })());
});
