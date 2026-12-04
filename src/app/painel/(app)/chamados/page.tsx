import { redirect } from 'next/navigation'
import { WaiterBoard } from '@/components/panel/WaiterBoard'
import { requireTenant } from '@/server/session'

export default async function ChamadosPage() {
  const { tenant } = await requireTenant()
  if (tenant.kind !== 'BUSINESS') redirect('/painel')
  return <WaiterBoard />
}
