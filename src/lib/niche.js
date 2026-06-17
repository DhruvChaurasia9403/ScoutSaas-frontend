// Maps a raw OSM business category (e.g. "fast_food", "bar") onto a clean display
// label, a Material Symbols icon, and a colour tone. The roster, pipeline cards and
// saved cards all render niches through this so they read as polished, human labels
// instead of raw lowercase_underscore tags.

const CATEGORY = {
  restaurant:     { label: 'Restaurant',   icon: 'restaurant',                 tone: 'amber' },
  fast_food:      { label: 'Fast Food',    icon: 'lunch_dining',               tone: 'amber' },
  cafe:           { label: 'Café',         icon: 'local_cafe',                 tone: 'amber' },
  bar:            { label: 'Bar',          icon: 'sports_bar',                 tone: 'violet' },
  pub:            { label: 'Pub',          icon: 'sports_bar',                 tone: 'violet' },
  bakery:         { label: 'Bakery',       icon: 'bakery_dining',              tone: 'amber' },
  hotel:          { label: 'Hotel',        icon: 'hotel',                      tone: 'cyan' },
  guest_house:    { label: 'Guest House',  icon: 'cottage',                    tone: 'cyan' },
  hairdresser:    { label: 'Salon',        icon: 'content_cut',                tone: 'pink' },
  beauty:         { label: 'Beauty',       icon: 'face_retouching_natural',    tone: 'pink' },
  spa:            { label: 'Spa',          icon: 'spa',                        tone: 'pink' },
  fitness_centre: { label: 'Fitness',      icon: 'fitness_center',             tone: 'green' },
  gym:            { label: 'Gym',          icon: 'fitness_center',             tone: 'green' },
  dentist:        { label: 'Dentist',      icon: 'dentistry',                  tone: 'cyan' },
  clinic:         { label: 'Clinic',       icon: 'medical_services',           tone: 'cyan' },
  doctors:        { label: 'Doctor',       icon: 'stethoscope',                tone: 'cyan' },
  pharmacy:       { label: 'Pharmacy',     icon: 'local_pharmacy',             tone: 'green' },
  school:         { label: 'School',       icon: 'school',                     tone: 'violet' },
  college:        { label: 'College',      icon: 'school',                     tone: 'violet' },
  estate_agent:   { label: 'Real Estate',  icon: 'real_estate_agent',          tone: 'cyan' },
  lawyer:         { label: 'Law Firm',     icon: 'gavel',                      tone: 'slate' },
  accountant:     { label: 'Accountant',   icon: 'calculate',                  tone: 'slate' },
  car_repair:     { label: 'Auto Repair',  icon: 'car_repair',                 tone: 'slate' },
  clothes:        { label: 'Apparel',      icon: 'checkroom',                  tone: 'pink' },
  convenience:    { label: 'Convenience',  icon: 'storefront',                 tone: 'amber' },
  supermarket:    { label: 'Supermarket',  icon: 'local_grocery_store',        tone: 'green' },
  florist:        { label: 'Florist',      icon: 'local_florist',              tone: 'pink' },
  jewelry:        { label: 'Jewelry',      icon: 'diamond',                    tone: 'amber' },
};

/** Resolve a raw category to { label, icon, tone }, title-casing anything unknown. */
export function nicheMeta(category) {
  if (!category) return { label: 'Uncategorized', icon: 'category', tone: 'slate' };
  const key = String(category).toLowerCase().trim();
  if (CATEGORY[key]) return CATEGORY[key];
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return { label, icon: 'storefront', tone: 'slate' };
}

/** Tailwind classes per tone — soft tinted chip that adapts to the active theme tokens. */
export const NICHE_TONES = {
  amber:  'bg-[rgba(245,158,11,0.1)] text-secondary border-[rgba(245,158,11,0.22)]',
  violet: 'bg-[rgba(99,102,241,0.1)] text-primary border-[rgba(99,102,241,0.22)]',
  cyan:   'bg-[rgba(34,211,238,0.1)] text-tertiary border-[rgba(34,211,238,0.22)]',
  green:  'bg-[rgba(52,211,153,0.1)] text-success border-[rgba(52,211,153,0.24)]',
  pink:   'bg-[rgba(236,72,153,0.1)] text-[#ec4899] border-[rgba(236,72,153,0.24)]',
  slate:  'bg-surface-container-high text-on-surface-variant border-outline-variant',
};
