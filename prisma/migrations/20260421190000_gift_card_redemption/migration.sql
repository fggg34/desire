-- One-time gift card redemption at checkout (balance applied to order; code cannot be reused).
ALTER TABLE `GiftCard` ADD COLUMN `redeemedAt` DATETIME(3) NULL,
ADD COLUMN `redeemedOrderId` VARCHAR(191) NULL;

CREATE INDEX `GiftCard_redeemedOrderId_idx` ON `GiftCard`(`redeemedOrderId`);

ALTER TABLE `GiftCard` ADD CONSTRAINT `GiftCard_redeemedOrderId_fkey` FOREIGN KEY (`redeemedOrderId`) REFERENCES `Order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
