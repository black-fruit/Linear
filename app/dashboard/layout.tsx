import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Sidebar } from '../components/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/login')
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar role={session.user.role} />
      <div style={{ 
        flex: 1, 
        height: '100vh',
        overflowY: 'auto',
        backgroundColor: '#f6f8fa'
      }}>
        {children}
      </div>
    </div>
  )
}
