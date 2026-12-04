

import Landing from "./components/auths/Landing"
import Register from "./components/auths/Register";
import Login from "./components/auths/Login";

import TrackingResults from "./components/TrackingResults";

import UserDashboard from "./components/UserDashboard";

import CreateShipments from "./components/shipments/CreateShipments";
import RecentShipmentsPage from "./components/shipments/RecentShipmentsPage";

import Quotes from "./components/quotings/Quotes";
import { ProtectedRoute, PublicRoute } from "./components/RouteGuards";

import Profile from "./components/user/Profile";
import SavedAddresses from "./components/user/SavedAddresses";
import Notifications from "./components/notifications/Notifications";
import NotFound from "./components/NotFound";

import { NotificationProvider } from "./context/NotificationContext";

import Support from "./components/support/Support";

import AdminRoute from "./components/admin/AdminRoute";
import AdminDashboard from "./components/admin/AdminDashboard";
import AdminPricing from "./components/admin/AdminPricing";
import AcceptInvite from "./components/admin/AcceptInvite";

import CustomerManagement from "./components/admin/CustomerManagement";
import StaffManagement from "./components/admin/StaffManagement";

import ParcelDashboard from "./components/admin/ParcelDashboard";

import AdminSupport from "./components/admin/AdminSupport";
import AdminNotifications from "./components/admin/AdminNotifications";
import AdminProfile from "./components/admin/AdminProfile";


import {Routes, Route} from "react-router-dom";

function App() {

  return (
    <NotificationProvider>
      <Routes>
        <Route path = '/' element = {<Landing/>} />
        <Route path = '/login' element = {<PublicRoute><Login/></PublicRoute>} />
        <Route path = '/register' element = {<PublicRoute><Register/></PublicRoute>} />
        <Route path = '/dashboard' element = {<ProtectedRoute><UserDashboard/></ProtectedRoute>} />

         <Route path = '/tracking' element = {<ProtectedRoute><TrackingResults/></ProtectedRoute>} />
         <Route path = '/tracking/:trackingId' element = {<ProtectedRoute><TrackingResults/></ProtectedRoute>} />

         <Route path = '/createShipments' element = {<ProtectedRoute><CreateShipments/></ProtectedRoute>} />
         <Route path = '/editShipments/:trackingId' element = {<ProtectedRoute><CreateShipments/></ProtectedRoute>} />

         <Route path = '/recentshipmentspage' element = {<ProtectedRoute><RecentShipmentsPage/></ProtectedRoute>} />

         <Route path = '/quotes' element = {<ProtectedRoute><Quotes/></ProtectedRoute>} />

         <Route path = '/profile' element = {<ProtectedRoute><Profile/></ProtectedRoute>} />
         <Route path = '/addresses' element = {<ProtectedRoute><SavedAddresses/></ProtectedRoute>} />

         <Route path = '/notifications' element = {<ProtectedRoute><Notifications/></ProtectedRoute>} />

         <Route path = '/support' element = {<ProtectedRoute><Support/></ProtectedRoute>} />

         <Route path = '/admin' element = {<AdminRoute><AdminDashboard/></AdminRoute>} />
         <Route path = '/admin/pricing' element = {<AdminRoute><AdminPricing/></AdminRoute>} />
         <Route path = '/accept-invite/:token' element = {<AcceptInvite/>} />
         <Route path = '/parcel-dashboard/:trackingId' element = {<AdminRoute><ParcelDashboard/></AdminRoute>} />

         <Route path = '/admin/customers' element = {<AdminRoute><CustomerManagement/></AdminRoute>} />
         <Route path = '/admin/staff' element = {<AdminRoute><StaffManagement/></AdminRoute>} />
         <Route path = '/admin/support' element = {<AdminRoute><AdminSupport/></AdminRoute>} />
         <Route path = '/admin/notifications' element = {<AdminRoute><AdminNotifications/></AdminRoute>} />
         <Route path = '/admin/profile' element = {<AdminRoute><AdminProfile/></AdminRoute>} />
         <Route path = '*' element = {<NotFound/>} />

      </Routes>
    </NotificationProvider>
   )
};

export default App