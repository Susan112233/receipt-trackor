import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const demo = await prisma.user.upsert({
    where: { email: "demo@udrt.local" },
    update: {},
    create: {
      email: "demo@udrt.local",
      name: "Demo User",
      scanFrequency: "weekly",
    },
  });

  // A few example receipts
  const receipts = [
    {
      merchant: "Uber Eats",
      category: "Food & Dining",
      total: 24.50,
      currency: "USD",
      receivedAt: new Date(),
      subject: "Your Uber Eats receipt",
      rawText: "Thank you for your order. Subtotal $20, Tax $2, Tip $2.5, Total $24.50",
    },
    {
      merchant: "Amazon",
      category: "Shopping",
      total: 89.99,
      currency: "USD",
      receivedAt: new Date(Date.now() - 1000*60*60*24*3),
      subject: "Order confirmation",
      rawText: "Order total: $89.99",
    },
    {
      merchant: "City Power Co.",
      category: "Utilities",
      total: 67.15,
      currency: "USD",
      receivedAt: new Date(Date.now() - 1000*60*60*24*10),
      subject: "Electricity bill",
      rawText: "Amount due: $67.15",
    },
  ];

  for (const r of receipts) {
    await prisma.receipt.create({
      data: {
        userId: demo.id,
        ...r,
      },
    });
  }

  console.log("Seeded demo user and receipts");
}

main().finally(() => prisma.$disconnect());
