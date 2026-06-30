-- Brand allow/deny lists for checkout coupons (empty JSON array = no filter).
-- MariaDB-compatible: avoid DEFAULT (CAST(...AS JSON)); add nullable, backfill, then NOT NULL.

ALTER TABLE `Coupon` ADD COLUMN `includedBrandIds` JSON NULL;
ALTER TABLE `Coupon` ADD COLUMN `excludedBrandIds` JSON NULL;

UPDATE `Coupon` SET `includedBrandIds` = '[]' WHERE `includedBrandIds` IS NULL;
UPDATE `Coupon` SET `excludedBrandIds` = '[]' WHERE `excludedBrandIds` IS NULL;

ALTER TABLE `Coupon` MODIFY `includedBrandIds` JSON NOT NULL;
ALTER TABLE `Coupon` MODIFY `excludedBrandIds` JSON NOT NULL;
