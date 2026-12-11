import { Navigate, Route, Routes } from 'react-router-dom'
import { AgencySetup, Gate, Login } from './auth'
import { NewBrief, ShootDetail, Shoots } from './producer'
import { BookingDetail, Kyc, Start, SupplierHome, SupplierJoin } from './supplier'

export function LiveRoutes() {
  return (
    <Routes>
      <Route path="/app" element={<Gate />} />
      <Route path="/app/login" element={<Login />} />
      <Route path="/app/start" element={<Start />} />
      <Route path="/app/agency" element={<AgencySetup />} />
      <Route path="/app/join" element={<SupplierJoin />} />
      <Route path="/app/bookings" element={<SupplierHome />} />
      <Route path="/app/bookings/:id" element={<BookingDetail />} />
      <Route path="/app/kyc" element={<Kyc />} />
      <Route path="/app/brief" element={<NewBrief />} />
      <Route path="/app/shoots" element={<Shoots />} />
      <Route path="/app/shoots/:id" element={<ShootDetail />} />
      <Route path="/app/*" element={<Navigate to="/app" replace />} />
    </Routes>
  )
}
