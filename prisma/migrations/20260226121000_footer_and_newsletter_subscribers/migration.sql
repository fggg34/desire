-- SiteSettings: optional JSON footer (managed in Admin → Footer)
ALTER TABLE `SiteSettings` ADD COLUMN `footer` JSON NULL;

-- Newsletter signups from the storefront form
CREATE TABLE `NewsletterSubscriber` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `locale` VARCHAR(10) NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'footer',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `NewsletterSubscriber_email_key`(`email`),
    INDEX `NewsletterSubscriber_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
