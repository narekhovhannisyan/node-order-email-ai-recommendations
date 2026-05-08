import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Seeds the SQLite database with an active e-commerce product catalog.
 */
async function main(): Promise<void> {
  const products = [
    ["SKU-TSHIRT-001", "Classic Cotton T-Shirt", "Soft everyday t-shirt", 1999, "apparel", "tshirt,cotton,casual"],
    ["SKU-HOODIE-001", "Zip Hoodie", "Midweight zip hoodie", 4999, "apparel", "hoodie,outerwear,casual"],
    ["SKU-JEANS-001", "Slim Denim Jeans", "Stretch slim fit jeans", 6999, "apparel", "jeans,denim,bottoms"],
    ["SKU-SHOES-001", "Running Shoes", "Lightweight breathable runners", 8999, "footwear", "shoes,running,sport"],
    ["SKU-SOCKS-001", "Athletic Socks (3-Pack)", "Cushioned crew socks", 1499, "footwear", "socks,athletic,accessory"],
    ["SKU-BAG-001", "Everyday Backpack", "Water-resistant city backpack", 5999, "accessories", "backpack,travel,daily"],
    ["SKU-BOTTLE-001", "Insulated Water Bottle", "24oz vacuum insulated bottle", 2499, "accessories", "bottle,hydration,outdoor"],
    ["SKU-WATCH-001", "Sport Smartwatch", "Fitness and notification tracking", 12999, "electronics", "watch,fitness,smart"],
    ["SKU-EARBUDS-001", "Wireless Earbuds", "Noise-isolating earbuds", 7999, "electronics", "audio,earbuds,wireless"],
    ["SKU-CHARGER-001", "USB-C Fast Charger", "45W wall charger", 2999, "electronics", "charger,usb-c,power"],
    ["SKU-MOUSE-001", "Ergonomic Mouse", "Wireless ergonomic design", 3999, "electronics", "mouse,office,wireless"],
    ["SKU-MAT-001", "Yoga Mat", "Non-slip exercise mat", 3499, "sports", "fitness,yoga,exercise"],
  ];

  await prisma.product.deleteMany();

  await prisma.product.createMany({
    data: products.map(([sku, name, description, price, category, tags]) => ({
      sku,
      name,
      description,
      price,
      category,
      tags,
      currency: "usd",
      active: true,
    })),
  });
}

main()
  .catch((error) => {
    console.error("Prisma seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
