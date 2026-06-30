-- Optional ingredients block on PDP (mutually exclusive with fragrance pyramid notes).
ALTER TABLE `Product`
ADD COLUMN `showIngredients` BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN `ingredients` TEXT NULL;
