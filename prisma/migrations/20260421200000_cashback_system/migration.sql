-- Cashback balance, per-order earn/spend flags, and transaction ledger (ALL / Lek).
ALTER TABLE `User` ADD COLUMN `cashbackBalance` DOUBLE NOT NULL DEFAULT 0;

ALTER TABLE `Order`
ADD COLUMN `cashbackUsed` DOUBLE NOT NULL DEFAULT 0,
ADD COLUMN `cashbackEarned` DOUBLE NOT NULL DEFAULT 0,
ADD COLUMN `cashbackCreditProcessed` BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE `CashbackTransaction` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `amountLek` DOUBLE NOT NULL,
    `balanceAfter` DOUBLE NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `CashbackTransaction_userId_idx` ON `CashbackTransaction`(`userId`);
CREATE INDEX `CashbackTransaction_orderId_idx` ON `CashbackTransaction`(`orderId`);

ALTER TABLE `CashbackTransaction` ADD CONSTRAINT `CashbackTransaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CashbackTransaction` ADD CONSTRAINT `CashbackTransaction_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
