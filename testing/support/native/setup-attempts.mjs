// Printed, with a reason, when this hosted machine cannot run VoiceOver at
// all. A workflow can match it to rerun the job on a fresh machine. Aloud's
// setup (src/web/voiceover-setup.mjs) prints it and decides when; this copy
// is for the rerun workflow, which has no Aloud checkout, and setup.mjs
// refuses to run when the two differ.
export const SETUP_UNAVAILABLE = "VOICEOVER_SETUP_UNAVAILABLE";
