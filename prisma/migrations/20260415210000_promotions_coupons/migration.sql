-- Product-level promotion (% off base / sale price)
ALTER TABLE `Product` ADD COLUMN `discountPercentage` DOUBLE NOT NULL DEFAULT 0;

-- Order-level coupons (saved on Order for net revenue reporting)
ALTER TABLE `Order` ADD COLUMN `couponCode` VARCHAR(191) NULL;
ALTER TABLE `Order` ADD COLUMN `couponDiscount` DOUBLE NOT NULL DEFAULT 0;

CREATE TABLE `Coupon` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `discountPercent` DOUBLE NOT NULL,
    `expiryDate` DATETIME(3) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Coupon_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
