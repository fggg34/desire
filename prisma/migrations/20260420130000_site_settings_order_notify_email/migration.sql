-- New-order notification address (editable in Admin → Settings).
ALTER TABLE `SiteSettings` ADD COLUMN `orderNotifyEmail` VARCHAR(320) NULL;
