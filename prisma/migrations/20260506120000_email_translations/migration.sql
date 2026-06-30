-- Editable copy for transactional emails (Admin → Email translations)
CREATE TABLE `EmailTranslation` (
    `id` VARCHAR(191) NOT NULL,
    `emailType` VARCHAR(64) NOT NULL,
    `key` VARCHAR(160) NOT NULL,
    `locale` VARCHAR(10) NOT NULL,
    `value` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `EmailTranslation_emailType_key_locale_key`(`emailType`, `key`, `locale`),
    INDEX `EmailTranslation_emailType_idx`(`emailType`),
    INDEX `EmailTranslation_locale_idx`(`locale`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
