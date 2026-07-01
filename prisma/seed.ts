import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/auth'

const prisma = new PrismaClient()

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@desire.local'
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin123'
  const passwordHash = await hashPassword(adminPassword)
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    create: { email: adminEmail, passwordHash },
    update: { passwordHash },
  })
  console.log(`Admin user ready: ${adminEmail} (set ADMIN_EMAIL / ADMIN_PASSWORD to override)`)

  await prisma.productVariation.deleteMany()
  await prisma.product.deleteMany()
  await prisma.attributeTerm.deleteMany()
  await prisma.attribute.deleteMany()
  await prisma.category.deleteMany()
  await prisma.brand.deleteMany()

  const b1 = await prisma.brand.create({
    data: {
      name: 'Maison Soleil',
      slug: 'maison-soleil',
      description: 'Signature fragrances',
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=200&h=200&fit=crop',
    },
  })
  const b2 = await prisma.brand.create({
    data: {
      name: 'Atelier Blanc',
      slug: 'atelier-blanc',
      description: 'Radiant citrus-floral',
    },
  })

  const catPerfumes = await prisma.category.create({
    data: {
      name: 'Perfumes',
      slug: 'perfumes',
      description: 'Fine fragrances',
      image: '/images/cat-perfumes.jpg',
    },
  })
  const catSkincare = await prisma.category.create({
    data: {
      name: 'Skincare',
      slug: 'skincare',
      description: 'Luxury skincare',
      image: '/images/cat-skincare.jpg',
    },
  })

  const attrSize = await prisma.attribute.create({
    data: {
      name: 'Size',
      slug: 'size',
      type: 'select',
      terms: {
        create: [
          { name: '2ml Sample', slug: '2ml-sample' },
          { name: '50ml', slug: '50ml' },
          { name: '100ml', slug: '100ml' },
        ],
      },
    },
  })

  await prisma.product.create({
    data: {
      slug: 'noir-absolu',
      name: 'Noir Absolu',
      description:
        'Noir Absolu is an ode to the night — deep, resinous, and infinitely complex.',
      shortDescription: 'A smoky, resinous oriental built around Cambodian oud.',
      sku: 'NS-NAB-001',
      type: 'variable',
      price: 145,
      salePrice: null,
      stock: 45,
      manageStock: true,
      backorders: 'disallow',
      brandId: b1.id,
      categories: { connect: [{ id: catPerfumes.id }] },
      productAttrs: { Size: ['2ml Sample', '50ml', '100ml'] },
      image: '/images/product-1.jpg',
      gallery: ['/images/product-2.jpg', '/images/product-4.jpg'],
      howToUse: 'Apply to pulse points.',
      topNotes: 'Saffron, black pepper, bergamot',
      middleNotes: 'Oud Cambodge, iris pallida, rose absolute',
      baseNotes: 'Benzoin resinoid, labdanum, sandalwood, vetiver, musk',
      tags: ['woody', 'oud', 'oriental'],
      isNew: true,
      isBestseller: false,
      variations: {
        create: [
          { sku: 'NS-NAB-2ML', price: 18, stock: 20, attributes: { Size: '2ml Sample' } },
          { sku: 'NS-NAB-50', price: 145, stock: 15, attributes: { Size: '50ml' } },
          { sku: 'NS-NAB-100', price: 245, stock: 10, attributes: { Size: '100ml' } },
        ],
      },
    },
  })

  await prisma.product.create({
    data: {
      slug: 'eau-de-lumiere',
      name: 'Eau de Lumière',
      description: 'Eau de Lumière opens like morning light — effervescent bergamot and neroli.',
      shortDescription: 'A radiant citrus-floral built on Calabrian bergamot.',
      sku: 'AB-EDL-001',
      type: 'simple',
      price: 115,
      salePrice: 99,
      stock: 30,
      manageStock: true,
      backorders: 'notify',
      brandId: b2.id,
      categories: { connect: [{ id: catPerfumes.id }] },
      productAttrs: {},
      image: '/images/product-3.jpg',
      gallery: [],
      howToUse: 'Spray generously.',
      tags: ['citrus', 'floral', 'fresh'],
      isNew: false,
      isBestseller: true,
    },
  })

  await prisma.product.create({
    data: {
      slug: 'radiance-serum',
      name: 'Radiance Serum',
      description: 'A concentrated vitamin-C serum that visibly brightens.',
      shortDescription: 'Vitamin-C serum for even skin tone.',
      sku: 'SK-RS-001',
      type: 'simple',
      price: 65,
      stock: 40,
      manageStock: true,
      backorders: 'disallow',
      brandId: b1.id,
      categories: { connect: [{ id: catSkincare.id }] },
      productAttrs: {},
      image: '/images/product-5.jpg',
      gallery: ['/images/product-6.jpg'],
      tags: ['face', 'serum', 'brightening'],
      isNew: true,
      isBestseller: true,
    },
  })

  console.log('Seed OK')
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e)
    prisma.$disconnect()
    process.exit(1)
  })
