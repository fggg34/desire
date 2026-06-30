-- New variations default to in stock; backfill legacy rows that were saved as 0.
ALTER TABLE `ProductVariation` MODIFY `stock` INT NOT NULL DEFAULT 1;
UPDATE `ProductVariation` SET `stock` = 1 WHERE `stock` = 0;
