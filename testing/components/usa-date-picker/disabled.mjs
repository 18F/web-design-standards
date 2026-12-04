/** The native and ARIA state a field and its toggle carry in each example. */
export const states = {
  enabled: { disabled: false, aria: null, readonly: false },
  disabled: { disabled: true, aria: null, readonly: false },
  "aria-disabled": { disabled: false, aria: "true", readonly: true },
};
