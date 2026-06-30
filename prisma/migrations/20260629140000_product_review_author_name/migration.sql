-- Admin-added reviews store a display name without creating a storefront customer.
ALTER TABLE `ProductReview` ADD COLUMN `authorName` VARCHAR(191) NULL;

-- Backfill names from legacy internal review users before detaching them.
UPDATE `ProductReview` pr
INNER JOIN `User` u ON pr.`userId` = u.`id`
SET pr.`authorName` = u.`name`
WHERE u.`email` LIKE '%@reviews.internal.dimocenter%';

ALTER TABLE `ProductReview` DROP FOREIGN KEY `ProductReview_userId_fkey`;

ALTER TABLE `ProductReview` MODIFY `userId` VARCHAR(191) NULL;

UPDATE `ProductReview` pr
INNER JOIN `User` u ON pr.`userId` = u.`id`
SET pr.`userId` = NULL
WHERE u.`email` LIKE '%@reviews.internal.dimocenter%';

ALTER TABLE `ProductReview` ADD CONSTRAINT `ProductReview_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

DELETE FROM `User` WHERE `email` LIKE '%@reviews.internal.dimocenter%';
