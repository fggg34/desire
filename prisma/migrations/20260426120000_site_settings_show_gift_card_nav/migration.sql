-- Add toggle for the header gift card shortcut (default: visible, matches prior behavior)
-- MySQL / MariaDB: use backticks for identifiers (same as other migrations in this project)
ALTER TABLE `SiteSettings` ADD COLUMN `showGiftCardInNav` BOOLEAN NOT NULL DEFAULT true;
