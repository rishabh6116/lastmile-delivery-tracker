import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import PlaceOrder from './pages/customer/PlaceOrder';
import MyOrders from './pages/customer/MyOrders';
import OrderDetail from './pages/customer/OrderDetail';
import AgentOrders from './pages/agent/AgentOrders';
import AdminOrders from './pages/admin/AdminOrders';
import Zones from './pages/admin/Zones';
import RateCards from './pages/admin/RateCards';
import Agents from './pages/admin/Agents';

function ProtectedRoute({ roles, children }) {
  const { user, token } = useAuth();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/${user.role}`} replace />;
  return children;
}

function RoleHome() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const map = { customer: '/customer/place-order', agent: '/agent/orders', admin: '/admin/orders' };
  return <Navigate to={map[user.role]} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/customer" element={<ProtectedRoute roles={['customer']}><RoleHome /></ProtectedRoute>} />
          <Route path="/customer/place-order" element={<ProtectedRoute roles={['customer']}><PlaceOrder /></ProtectedRoute>} />
          <Route path="/customer/orders" element={<ProtectedRoute roles={['customer']}><MyOrders /></ProtectedRoute>} />
          <Route path="/customer/orders/:id" element={<ProtectedRoute roles={['customer']}><OrderDetail /></ProtectedRoute>} />

          <Route path="/agent" element={<ProtectedRoute roles={['agent']}><RoleHome /></ProtectedRoute>} />
          <Route path="/agent/orders" element={<ProtectedRoute roles={['agent']}><AgentOrders /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><RoleHome /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute roles={['admin']}><AdminOrders /></ProtectedRoute>} />
          <Route path="/admin/zones" element={<ProtectedRoute roles={['admin']}><Zones /></ProtectedRoute>} />
          <Route path="/admin/rate-cards" element={<ProtectedRoute roles={['admin']}><RateCards /></ProtectedRoute>} />
          <Route path="/admin/agents" element={<ProtectedRoute roles={['admin']}><Agents /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
