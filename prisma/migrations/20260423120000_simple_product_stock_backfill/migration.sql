-- Simple products: align Product.stock with sellable price (matches app `variationIsSellable`).
-- Effective unit = salePrice when salePrice IS NOT NULL, else price.
-- Not sellable (effective <= 0) -> out of stock (0).
-- Sellable -> in stock (1).

UPDATE `Product`
SET `stock` = 0
WHERE `type` = 'simple'
  AND NOT (
    CASE
      WHEN `salePrice` IS NOT NULL THEN `salePrice` > 0
      ELSE `price` > 0
    END
  );

UPDATE `Product`
SET `stock` = 1
WHERE `type` = 'simple'
  AND (
    CASE
      WHEN `salePrice` IS NOT NULL THEN `salePrice` > 0
      ELSE `price` > 0
    END
  );
