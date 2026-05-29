// Initialize Optimizely and dataLayer as arrays if not already set by GTM or other scripts
window.optimizely = window.optimizely || [];
window.dataLayer = window.dataLayer || [];

// Unique custom event name used to bridge dataLayer pushes to document event listeners
const notificationName = 'dataLayerPush';

// Proxy dataLayer so every push also dispatches a document-level custom event.
// This allows independent listeners to subscribe without chaining push overrides.
// Using a Proxy (rather than replacing dataLayer.push directly) ensures that errors
// in the dispatch logic can never prevent GTM from receiving the original push.
window.dataLayer = new Proxy(window.dataLayer, {
  get(target, prop) {
    if (prop === 'push') {
      // Return a wrapper function that dispatches before delegating to the original push.
      // GTM only pushes one object at a time, but we iterate args defensively.
      return (...args) => {
        // Iterate over all events that are pushed
        args.forEach((event) => {
          // Dispatch an event to the document
          if (event) {
            try {
              // Dispatch a custom event so listeners can react without knowing about each other
              document.dispatchEvent(new CustomEvent(notificationName, { detail: event }));
            } catch (e) {
              // Log but never throw, GTM must always receive the push regardless
              console.warn('Optimizely is unable to capture GTM event.', e);
            }
          }
        });
        // Delegate to the original push, respecting any override GTM may have applied
        return target.push(...args);
      };
    } else {
      // Pass through all other property access (e.g. .find, .length) unchanged
      return target[prop];
    }
  }
});

// Subscribe to a specific GTM event name and forward it to a callback.
// Checks existing dataLayer entries first to handle events that fired before this
// script loaded, then falls back to listening for future pushes via the Proxy above.
const forwardDataLayerEvent = (eventName, forward) => {
  // Forward any events that were pushed before this script loaded
  window.dataLayer
    .filter(({event}) => event === eventName)
    .forEach(forward);

  // Always listen for future pushes, regardless of existing entries
  document.addEventListener(notificationName, ({detail}) => {
    if (detail.event === eventName) {
      forward(detail);
    }
  });
};

// Forward add_to_cart from dataLayer to Optimizely
forwardDataLayerEvent(
  'add_to_cart',
  ({ecommerce}) => {
    const {currency, items} = ecommerce;
    window.optimizely.push({
      type: 'event',
      eventName: 'addToCart',
      tags: {
        value: items.reduce((accumulator, {quantity}) => accumulator + quantity, 0),
      },
      properties: {
        currencyCode: currency,
        productNames: items.map(({item_name}) => item_name).join(','),
        productIds: items.map(({item_id}) => item_id).join(','),
        productVariants: items.map(({item_variant}) => item_variant).join(','),
      },
    });
  }
);

// Forward begin_checkout from dataLayer to Optimizely
forwardDataLayerEvent(
  'begin_checkout',
  ({ecommerce}) => {
    const {currency, items} = ecommerce;
    window.optimizely.push({
      type: 'event',
      eventName: 'startCheckout',
      tags: {
        value: items.reduce((accumulator, {quantity}) => accumulator + quantity, 0),
      },
      properties: {
        currencyCode: currency,
        productNames: items.map(({item_name}) => item_name).join(','),
        productIds: items.map(({item_id}) => item_id).join(','),
        productVariants: items.map(({item_variant}) => item_variant).join(','),
      },
    });
  }
);

// Set the country attribute from sessionStorage if already available.
// No polling, if the value isn't set by now, audience evaluation has likely
// already occurred and will be picked up correctly on the next page load.
const countryCode = sessionStorage.getItem('countryCode');
if (countryCode) {
  window.optimizely.push({
    type: 'user',
    attributes: { country: countryCode },
  });
}