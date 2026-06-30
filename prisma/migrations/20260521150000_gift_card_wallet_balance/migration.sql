-- Gift-card wallet balance (partial redemption remainder + checkout spend).
ALTER TABLE `User` ADD COLUMN `giftCardBalanceLek` DOUBLE NOT NULL DEFAULT 0;

ALTER TABLE `Order` ADD COLUMN `giftCardBalanceUsed` DOUBLE NOT NULL DEFAULT 0;

CREATE TABLE `GiftCardBalanceTransaction` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `amountLek` DOUBLE NOT NULL,
    `balanceAfter` DOUBLE NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `GiftCardBalanceTransaction_userId_idx` ON `GiftCardBalanceTransaction`(`userId`);
CREATE INDEX `GiftCardBalanceTransaction_orderId_idx` ON `GiftCardBalanceTransaction`(`orderId`);

ALTER TABLE `GiftCardBalanceTransaction` ADD CONSTRAINT `GiftCardBalanceTransaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `GiftCardBalanceTransaction` ADD CONSTRAINT `GiftCardBalanceTransaction_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
