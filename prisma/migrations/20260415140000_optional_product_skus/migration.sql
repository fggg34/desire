-- Optional SKU on products and variations (multiple NULLs allowed on unique Product.sku in MySQL)
ALTER TABLE `Product` MODIFY `sku` VARCHAR(191) NULL;
ALTER TABLE `ProductVariation` MODIFY `sku` VARCHAR(191) NULL;
