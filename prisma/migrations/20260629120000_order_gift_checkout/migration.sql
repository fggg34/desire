-- Customer marked checkout as a gift order (wrapping / card message).
ALTER TABLE `Order` ADD COLUMN `isGiftOrder` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `Order` ADD COLUMN `giftMessage` TEXT NULL;
