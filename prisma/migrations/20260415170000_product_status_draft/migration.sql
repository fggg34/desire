-- draft | published — drafts are hidden from the storefront
ALTER TABLE `Product` ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'published';
