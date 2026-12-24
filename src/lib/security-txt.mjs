const LIFETIME_DAYS = 180;

/** @param {Date} built */
export const securityTxt = (built) => {
  const expires = new Date(built.getTime() + LIFETIME_DAYS * 86_400_000);
  return `# Report a security problem with singletenant.ai.
# For a wrong fact, see https://singletenant.ai/corrections/
Contact: mailto:simon@singletenant.ai
Expires: ${expires.toISOString().replace(/\.\d+Z$/, 'Z')}
Preferred-Languages: en
Canonical: https://singletenant.ai/.well-known/security.txt
`;
};
