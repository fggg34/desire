-- Idempotent: add SiteSettings JSON columns only when missing (safe if already applied via db push).

SET @db := DATABASE();

SET @sql := IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'SiteSettings' AND COLUMN_NAME = 'catalogFacetConfig') = 0,
  'ALTER TABLE `SiteSettings` ADD COLUMN `catalogFacetConfig` JSON NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql := IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'SiteSettings' AND COLUMN_NAME = 'firstOrderExclusions') = 0,
  'ALTER TABLE `SiteSettings` ADD COLUMN `firstOrderExclusions` JSON NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql := IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'SiteSettings' AND COLUMN_NAME = 'firstOrderLoginPopup') = 0,
  'ALTER TABLE `SiteSettings` ADD COLUMN `firstOrderLoginPopup` JSON NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
