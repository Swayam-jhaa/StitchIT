import { getAdminOrders, getAdminProducts, getAdminMeasurementTemplates, getAdminActivityLogs } from "@/server/admin.queries";
import { prisma } from "@/server/db";
import AdminDashboardClient from "./AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [orders, products, templates, activityLogs, categories] = await Promise.all([
    getAdminOrders(),
    getAdminProducts(),
    getAdminMeasurementTemplates(),
    getAdminActivityLogs(),
    prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true }
    })
  ]);

  return (
    <AdminDashboardClient
      initialOrders={orders}
      initialProducts={products}
      initialTemplates={templates}
      initialActivityLogs={activityLogs}
      categories={categories}
    />
  );
}
