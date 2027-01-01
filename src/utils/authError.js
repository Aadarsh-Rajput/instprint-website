// Never show raw Clerk/developer text (long messages, URLs, SDK upgrade
// notices) to users -- map known codes, everything else is one short line.
export function friendlyAuthError(err) {
  const code = err?.errors?.[0]?.code || '';
  if (code.includes('form_code_incorrect') || code.includes('verification_failed')) return 'Wrong OTP. Check the 6 digits and try again.';
  if (code.includes('expired')) return 'OTP expired. Send a new OTP.';
  if (code.includes('too_many') || err?.status === 429) return 'Too many tries. Wait some time and try again.';
  if (code.includes('form_identifier_not_found') || code.includes('not_found')) return 'No account for this email yet. Try again.';
  if (code.includes('form_identifier_exists') || code.includes('exists')) return 'Account already exists. Send OTP again.';
  if (code.includes('form_param_format_invalid') || code.includes('form_param_nil')) return 'Check your email ID and try again.';
  if (code.includes('captcha') || code.includes('action_blocked')) return 'Browser check failed. Turn off ad blocker / private mode and try again.';
  return 'OTP could not be sent. Check connection and try again.';
}
