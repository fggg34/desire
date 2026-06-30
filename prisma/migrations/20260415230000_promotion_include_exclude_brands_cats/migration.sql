-- CreateTable
CREATE TABLE `PromotionIncludedCategory` (
    `promotionId` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,

    INDEX `PromotionIncludedCategory_categoryId_idx`(`categoryId`),
    PRIMARY KEY (`promotionId`, `categoryId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PromotionIncludedBrand` (
    `promotionId` VARCHAR(191) NOT NULL,
    `brandId` VARCHAR(191) NOT NULL,

    INDEX `PromotionIncludedBrand_brandId_idx`(`brandId`),
    PRIMARY KEY (`promotionId`, `brandId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PromotionExcludedBrand` (
    `promotionId` VARCHAR(191) NOT NULL,
    `brandId` VARCHAR(191) NOT NULL,

    INDEX `PromotionExcludedBrand_brandId_idx`(`brandId`),
    PRIMARY KEY (`promotionId`, `brandId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PromotionIncludedCategory` ADD CONSTRAINT `PromotionIncludedCategory_promotionId_fkey` FOREIGN KEY (`promotionId`) REFERENCES `Promotion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionIncludedCategory` ADD CONSTRAINT `PromotionIncludedCategory_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionIncludedBrand` ADD CONSTRAINT `PromotionIncludedBrand_promotionId_fkey` FOREIGN KEY (`promotionId`) REFERENCES `Promotion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionIncludedBrand` ADD CONSTRAINT `PromotionIncludedBrand_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `Brand`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionExcludedBrand` ADD CONSTRAINT `PromotionExcludedBrand_promotionId_fkey` FOREIGN KEY (`promotionId`) REFERENCES `Promotion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionExcludedBrand` ADD CONSTRAINT `PromotionExcludedBrand_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `Brand`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
