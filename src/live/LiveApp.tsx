import { Navigate, Route, Routes } from 'react-router-dom'
import { AgencySetup, Gate, Login } from './auth'
import { BrandPage } from './brand'
import { CancelShoot, Invoice, NewBrief, Rebook, ShootDetail, Shoots } from './producer'
import { BookingDetail, Deliver, Kyc, Start, SupplierHome, SupplierDispute, SupplierJoin, SupplierMoneyScreen } from './supplier'
import { InboxScreen } from './inbox'
import { OpsHome, OpsShoot } from './ops'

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
      <Route path="/app/shoots/:id/cancel" element={<CancelShoot />} />
      <Route path="/app/shoots/:id/rebook" element={<Rebook />} />
      <Route path="/app/shoots/:id/invoice" element={<Invoice />} />
      <Route path="/b/:token" element={<BrandPage />} />
      <Route path="/app/bookings/:id/deliver" element={<Deliver />} />
      <Route path="/app/money" element={<SupplierMoneyScreen />} />
      <Route path="/app/bookings/:id/dispute" element={<SupplierDispute />} />
      <Route path="/app/inbox" element={<InboxScreen />} />
      <Route path="/app/ops" element={<OpsHome />} />
      <Route path="/app/ops/shoots/:id" element={<OpsShoot />} />
      <Route path="/app/brief" element={<NewBrief />} />
      <Route path="/app/shoots" element={<Shoots />} />
      <Route path="/app/shoots/:id" element={<ShootDetail />} />
      <Route path="/app/*" element={<Navigate to="/app" replace />} />
    </Routes>
  )
}
