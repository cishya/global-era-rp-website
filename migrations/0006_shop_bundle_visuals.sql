-- 0006_shop_bundle_visuals.sql
-- Non-destructive migration updating fallback visuals on special non-coin shop bundles
-- to dedicated artwork in /images/shop/. Preserves any explicit admin image customizations.

UPDATE products
SET image_url = '/images/shop/ge-vip-executive.webp',
    image_alt = 'Matte-black titanium and brushed gold Global Era Executive VIP keycard and keyfob on dark obsidian slate',
    updated_at = datetime('now')
WHERE id = 'vip-executive-pass'
  AND image_url = '/images/shop/ge-coin-vault.webp';

UPDATE products
SET image_url = '/images/shop/ge-vanity-plate.webp',
    image_alt = 'Brushed obsidian and 24k gold Global Era custom vehicle vanity plate reading GLOBAL 01',
    updated_at = datetime('now')
WHERE id = 'item-vanity-plate'
  AND image_url = '/images/devblog/wale-autos.webp';

UPDATE products
SET image_url = '/images/shop/ge-interior-decor.webp',
    image_alt = 'Modern dark charcoal and warm amber luxury penthouse lounge interior furnishings',
    updated_at = datetime('now')
WHERE id = 'item-interior-decor'
  AND image_url = '/images/devblog/hillside-villa.webp';

UPDATE products
SET image_url = '/images/shop/ge-creator-pack.webp',
    image_alt = 'Matte-black and brushed gold broadcast studio microphone with acoustic panels and wave badges',
    updated_at = datetime('now')
WHERE id = 'digital-showroom-pass'
  AND image_url = '/images/world/world-enterprise.webp';
