import { CustomersTable } from '@/components/admin/customers/customers-table'
import { getAdminCustomers } from '@/lib/customer-queries'

export const dynamic = 'force-dynamic'

export default async function CustomersPage() {
  const customers = await getAdminCustomers()
  return <CustomersTable customers={customers} />
}
