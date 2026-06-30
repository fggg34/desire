-- Unused gift-card face value (after order discount) credited to user cashback when signed in.
ALTER TABLE `Order` ADD COLUMN `giftCardSurplusCashbackLek` DOUBLE NOT NULL DEFAULT 0;
