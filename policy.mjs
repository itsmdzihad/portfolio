export const ownerEmail='mdzihad2244@gmail.com';
export function allowed(profile){return profile?.email_verified===true && profile.email===ownerEmail}