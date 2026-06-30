-- Editable static storefront string overrides (per locale)
CREATE TABLE `StorefrontTranslation` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(120) NOT NULL,
    `locale` VARCHAR(10) NOT NULL,
    `value` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE UNIQUE INDEX `StorefrontTranslation_key_locale_key` ON `StorefrontTranslation`(`key`, `locale`);
CREATE INDEX `StorefrontTranslation_locale_idx` ON `StorefrontTranslation`(`locale`);
CREATE INDEX `StorefrontTranslation_key_idx` ON `StorefrontTranslation`(`key`);
