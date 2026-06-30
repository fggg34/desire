-- Add JSON columns for dynamic announcement bar and main navigation
ALTER TABLE `SiteSettings`
  ADD COLUMN `announcements` JSON NULL,
  ADD COLUMN `navigation` JSON NULL;
