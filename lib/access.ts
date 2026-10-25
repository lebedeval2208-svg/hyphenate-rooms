export function allowedAccount(email: string, domain: string | undefined, verified: boolean) {
  if (!verified) return false;
  const emails = (process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const domains = (process.env.ALLOWED_GOOGLE_DOMAINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  // Google's signed hd claim identifies a Workspace organization; a typed email suffix does not.
  return emails.includes(email.toLowerCase()) || (!!domain && domains.includes(domain.toLowerCase()));
}
