import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import Login from './pages/Login/Login';
import EventsOffice from './pages/EventsOffice/EventsOffice';
import Signup from './pages/Signup/Signup';
import Admin from './pages/Admin/admin';
import AddUser from './pages/AddUser/adduser';
import AdminBazaars from './pages/Admin/adminbazaars';
import AdminBooths from './pages/Admin/adminbooths'; 
import AdminEvents from './pages/Admin/adminevents';
import CreateBazaar from './pages/CreateEvent/createbazaar';
import CreateTrip from './pages/CreateEvent/createtrip';
import CreateConference from './pages/CreateEvent/createconference';
import CreateGym from './pages/CreateEvent/creategym';
import UshersSetup from './pages/EventsOffice/UshersSetup';
import EOUshers from './pages/EventsOffice/EOUshers';
import Landing from './pages/Landing/Landing';
import Events from './pages/Events/Events';
import Bazaars from './pages/Bazaars/Bazaars';
import EOEvents from './pages/EventsOffice/EOEvents';
import EOGym from './pages/EventsOffice/EOGym';
import EOBazaars from './pages/EventsOffice/EOBazaars';
import EOBooths from './pages/EventsOffice/EOBooths';
import ArchEvents from './pages/archevents/archevents';
import { Navbar, Footer } from './components/landing';
import RoleGuard from './components/auth/RoleGuard';
import AdminRequests from './pages/Admin/adminrequests';
import RegisteredEvents from './pages/RegisteredEvents/RegisteredEvents';
import WaitlistedEvents from './pages/WaitlistedEvents/WaitlistedEvents';
import GymSchedule from './pages/GymSchedule/GymSchedule';
import Favorites from './pages/Favorites/Favorites';
import PartnersPage from './pages/Loyalty/Partners'
import WhatsNew from './pages/WhatsNew/WhatsNew'
import Courts from './pages/Courts/Courts';
import MatchMaking from './pages/Courts/MatchMaking';
import Workshops from './pages/Professor/Workshops';
import WorkshopRequests from './pages/WorkshopReq/workshopReq';
import ScrollToTop from './components/common/ScrollToTop';
import VendorApplications from './pages/Vendor/VendorApplications';
import BoothApply from './pages/Vendor/BoothApply';
import LoyaltyProgram from './pages/Vendor/LoyaltyProgram';
import Notifications from './pages/Notifications/Notifications';
import Transactions from './pages/Transactions/Transactions';
import RewardPoints from './pages/RewardPoints/RewardPoints';
import ProfilePage from './pages/ProfilePage';
import VerifyEntry from './pages/VerifyEntry/VerifyEntry';
import ExternalVisitor from './pages/ExternalVisitor/ExternalVisitor';
import CreatePoll from './pages/EventsOffice/CreatePoll';
import EOPolls from './pages/EventsOffice/EOPolls';
import Polls from './pages/Polls/Polls';
import ViewReport from './pages/ViewReport/viewReport';
import SalesReport from './pages/ViewReport/sales';
import AdminLoyaltyPartners from './pages/Admin/AdminLoyaltyPartners';
import EOLoyaltyPartners from './pages/EventsOffice/EOLoyaltyPartners';
import PointsEarnedNotification from './components/RewardPoints/PointsEarnedNotification';
import useAuth from './hooks/useAuth';
import useTheme from './hooks/useTheme';
import toast, { Toaster } from 'react-hot-toast';
import StudentUshers from './pages/Student/Ushers';

const SERVER_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * Main App Component
 * 
 * Handles routing for the entire application
 */
function App() {
  const location = useLocation();
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [pointsNotification, setPointsNotification] = useState({ show: false, points: 0 });
  
  // Socket listener for points awarded and deducted notifications
  useEffect(() => {
    if (!isAuthenticated || !user || !['Student', 'Staff', 'TA', 'Professor'].includes(user.role)) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(SERVER_URL, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    socket.on('notification', (data) => {
      if (data.type === 'points_awarded') {
        console.log('💎 Points awarded notification received:', data);
        setPointsNotification({ show: true, points: data.points });
      } else if (data.type === 'points_deducted') {
        console.log('⚠️ Points deducted notification received:', data);
        toast.error(`${data.points} points deducted for cancelling your registration`, {
          duration: 4000,
          position: 'top-center',
          style: {
            background: '#dc2626',
            color: '#fff',
            padding: '16px',
            borderRadius: '10px',
            fontWeight: '600',
          },
          icon: '⚠️',
        });
      }
    });

    return () => {
      socket.off('notification');
      socket.disconnect();
    };
  }, [isAuthenticated, user]);
  
  // Role-based home component: redirect authenticated users by role away from Landing
  const RoleHome = () => {
    const { user, isAuthenticated } = useAuth();
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    const role = user?.role;
    if (['Student', 'Staff', 'TA', 'Professor'].includes(role)) return <Navigate to="/events" replace />;
    if (role === 'Vendor') return <Navigate to="/bazaars" replace />;
    if (role === 'Admin') return <Navigate to="/admin" replace />;
    if (role === 'EventOffice') return <Navigate to="/eventsoffice" replace />;
    return <Landing />;
  };
  const hideNav = (
    location.pathname === '/login' ||
    location.pathname === '/signup' ||
    location.pathname === '/verify-entry' ||
    location.pathname === '/events/external' ||
    location.pathname.startsWith('/eventsoffice') ||
    location.pathname.startsWith('/admin')
  );
  return (
    <div className="min-h-screen flex flex-col">
      {/* Points Earned Notification */}
      <PointsEarnedNotification
        points={pointsNotification.points}
        show={pointsNotification.show}
        onClose={() => setPointsNotification({ show: false, points: 0 })}
      />
      
      <Toaster 
        position="top-center" 
        reverseOrder={false}
        toastOptions={{
          style: {
            background: theme === 'dark' ? '#1e293b' : '#fff',
            color: theme === 'dark' ? '#fff' : '#0f172a',
            border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
          },
          success: {
            iconTheme: {
              primary: '#4f46e5',
              secondary: theme === 'dark' ? '#fff' : '#f8fafc',
            },
          },
        }}
      />
      <ScrollToTop behavior="auto" />
      {/* Navbar - shown on most pages, but hidden on auth, eventsoffice, and admin areas */}
      <Routes>
        <Route path="/login" element={null} />
        <Route path="/signup" element={null} />
        <Route path="/verify-entry" element={null} />
        <Route path="/events/external" element={null} />
        {/* Hide navbar for the Events Office section */}
        <Route path="/eventsoffice/*" element={null} />
        {/* Hide navbar for admin section and its subroutes */}
        <Route path="/admin/*" element={null} />
        <Route path="*" element={<Navbar />} />
      </Routes>

      {/* Main Content */}
  <main className={`flex-1 ${hideNav ? '' : 'pt-20'}`}>
        <Routes>
          {/* Home/Landing Route with role-based redirect */}
          <Route path="/" element={<RoleHome />} />
          
          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* Public Verification Routes - No auth required */}
          <Route path="/verify-entry" element={<VerifyEntry />} />
          <Route path="/events/external" element={<ExternalVisitor />} />
          
          {/* Events Office Route (guarded) */}
          <Route
            path="/eventsoffice"
            element={
              <RoleGuard allow={["EventOffice"]} redirectTo="/">
                {/* Redirect the base EventOffice path to the Events view */}
                <Navigate to="/eventsoffice/events" replace />
              </RoleGuard>
            }
          />
  <Route path="/eventsoffice/requests" element={<RoleGuard allow={["EventOffice"]}><WorkshopRequests /></RoleGuard>} />

          {/* Events Office Embedded Views */}
          <Route
            path="/eventsoffice/events"
            element={
              <RoleGuard allow={["EventOffice", "Admin"]} redirectTo="/">
                <EOEvents />
              </RoleGuard>
            }
          />
          <Route
            path="/eventsoffice/archevents"
            element={
              <RoleGuard allow={["EventOffice", "Admin"]} redirectTo="/">
                <ArchEvents />
              </RoleGuard>
            }
          />
          <Route
            path="/eventsoffice/bazaars"
            element={
              <RoleGuard allow={["EventOffice", "Admin"]} redirectTo="/">
                <EOBazaars />
              </RoleGuard>
            }
          />
          <Route
            path="/eventsoffice/booths"
            element={
              <RoleGuard allow={["EventOffice", "Admin"]} redirectTo="/">
                <EOBooths />
              </RoleGuard>
            }
          />
          <Route
            path="/eventsoffice/gym"
            element={
              <RoleGuard allow={["EventOffice", "Admin"]} redirectTo="/">
                <EOGym />
              </RoleGuard>
            }
          />
          
      {/* Admin Routes (guarded) */}
     <Route
       path="/admin"
       element={
         <RoleGuard allow={["Admin"]} redirectTo="/">
           <Admin />
         </RoleGuard>
       }
     />

  <Route path="/admin/adduser" element={<RoleGuard allow={["Admin"]}><AddUser /></RoleGuard>} />

  <Route path="/admin/bazaars" element={<RoleGuard allow={["Admin","EventOffice"]}><AdminBazaars /></RoleGuard>} />

  <Route path="/admin/booths" element={<RoleGuard allow={["Admin","EventOffice"]}><AdminBooths /></RoleGuard>} />
  <Route path="/admin/events" element={<RoleGuard allow={["Admin","EventOffice"]}><AdminEvents /></RoleGuard>} />
  <Route path="/admin/requests" element={<RoleGuard allow={["Admin","EventOffice"]}><AdminRequests /></RoleGuard>} />
  <Route path="/admin/reports" element={<RoleGuard allow={["Admin", "EventOffice"]}><ViewReport /></RoleGuard>} />
  <Route path="/admin/sales-report" element={<RoleGuard allow={["Admin", "EventOffice"]}><SalesReport /></RoleGuard>} />
  <Route path="/admin/loyalty-partners" element={<RoleGuard allow={["Admin"]}><AdminLoyaltyPartners /></RoleGuard>} />


  <Route path="/eventsoffice/createbazaar" element={<RoleGuard allow={["EventOffice"]}><CreateBazaar /></RoleGuard>} />
  <Route path="/eventsoffice/createtrip" element={<RoleGuard allow={["EventOffice"]}><CreateTrip /></RoleGuard>} />
  <Route path="/eventsoffice/createconference" element={<RoleGuard allow={["EventOffice"]}><CreateConference /></RoleGuard>} />
  <Route path="/eventsoffice/creategym" element={<RoleGuard allow={["EventOffice"]}><CreateGym /></RoleGuard>} />
  <Route path="/eventsoffice/ushers-setup" element={<RoleGuard allow={["EventOffice"]}><UshersSetup /></RoleGuard>} />
  <Route path="/eventsoffice/createpoll" element={<RoleGuard allow={["EventOffice"]}><CreatePoll /></RoleGuard>} />
  <Route path="/eventsoffice/polls" element={<RoleGuard allow={["EventOffice"]}><EOPolls /></RoleGuard>} />
  <Route path="/eventsoffice/reports" element={<RoleGuard allow={["EventOffice", "Admin"]}><ViewReport /></RoleGuard>} />
  <Route path="/eventsoffice/sales-report" element={<RoleGuard allow={["EventOffice", "Admin"]}><SalesReport /></RoleGuard>} />
  <Route path="/eventsoffice/loyalty-partners" element={<RoleGuard allow={["EventOffice"]}><EOLoyaltyPartners /></RoleGuard>} />
  <Route path="/eventsoffice/ushers" element={<RoleGuard allow={["EventOffice"]}><EOUshers /></RoleGuard>} />
          
          {/* Event Routes */}
           <Route path="/gym" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice"]}>
              <GymSchedule />
            </RoleGuard>
          } />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<Events />} />
          <Route path="/bazaars" element={<Bazaars />} />
          {/* Vendor */}
          <Route
            path="/vendor/applications"
            element={
              <RoleGuard allow={["Vendor"]} redirectTo="/">
                <VendorApplications />
              </RoleGuard>
            }
          />
          <Route
            path="/vendor/apply"
            element={
              <RoleGuard allow={["Vendor"]} redirectTo="/">
                <BoothApply />
              </RoleGuard>
            }
          />
          <Route
            path="/vendor/loyalty-program"
            element={
              <RoleGuard allow={["Vendor"]} redirectTo="/">
                <LoyaltyProgram />
              </RoleGuard>
            }
          />
          {/* New sections */}
          <Route path="/re" element={<RegisteredEvents />} />
          <Route path="/waitlisted-events" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor"]}><WaitlistedEvents /></RoleGuard>} />
          <Route path="/transactions" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor"]}><Transactions /></RoleGuard>} />
          <Route path="/reward-points" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor"]}><RewardPoints /></RoleGuard>} />
          <Route path="/favorites" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor"]}><Favorites /></RoleGuard>} />
          <Route path="/loyalty/partners" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice", "Admin"]}><PartnersPage /></RoleGuard>} />
          <Route path="/whats-new" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice", "Admin"]}><WhatsNew /></RoleGuard>} />
          <Route path="/courts" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice"]}>
              <Courts />
            </RoleGuard>
          } />
          <Route path="/courts/matchmaking" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice"]}>
              <MatchMaking />
            </RoleGuard>
          } />
          <Route path="/polls" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor"]}>
              <Polls />
            </RoleGuard>
          } />
          <Route path="/professor/workshops" element={<Workshops />} />
          <Route path="/notifications" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice", "Admin", "Vendor"]}>
              <Notifications />
            </RoleGuard>
          } />
          <Route path="/profile" element={
            <RoleGuard allow={["Student", "Staff", "TA", "Professor", "EventOffice", "Admin", "Vendor"]}>
              <ProfilePage />
            </RoleGuard>
          } />
          <Route path="/account/ushering" element={<RoleGuard allow={["Student", "Staff", "TA", "Professor"]}><StudentUshers /></RoleGuard>} />
          {/* Protected Routes - Add your dashboard/app routes here */}
          {/* <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} /> */}
          {/* <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} /> */}

          {/* 404 - Redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer - hidden on auth, eventsoffice, and admin pages */}
      <Routes>
        <Route path="/login" element={null} />
        <Route path="/signup" element={null} />
        <Route path="/verify-entry" element={null} />
        <Route path="/events/external" element={null} />
        <Route path="/eventsoffice/*" element={null} />
        <Route path="/admin/*" element={null} />
        <Route path="*" element={<Footer />} />
      </Routes>
    </div>
  );
}

export default App;
