import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import Home from "./pages/Home";

// Every other page loads on demand, which keeps the first visit small.
const About = lazy(() => import("./pages/About"));
const AccountLayout = lazy(() => import("./pages/account/AccountLayout"));
const Appointments = lazy(() => import("./pages/account/Appointments"));
const MyEvents = lazy(() => import("./pages/account/MyEvents"));
const MyMembership = lazy(() => import("./pages/account/MyMembership"));
const Notifications = lazy(() => import("./pages/account/Notifications"));
const AccountOverview = lazy(() => import("./pages/account/Overview"));
const PrayerRequests = lazy(() => import("./pages/account/PrayerRequests"));
const Profile = lazy(() => import("./pages/account/Profile"));
const SavedMedia = lazy(() => import("./pages/account/SavedMedia"));
const AdminAppointments = lazy(() => import("./pages/admin/AdminAppointments"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent"));
const AdminEventDetail = lazy(() => import("./pages/admin/AdminEventDetail"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminMedia = lazy(() => import("./pages/admin/AdminMedia"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AuditLog = lazy(() => import("./pages/admin/AuditLog"));
const MediaEditor = lazy(() => import("./pages/admin/MediaEditor"));
const RequestDetail = lazy(() => import("./pages/admin/RequestDetail"));
const Requests = lazy(() => import("./pages/admin/Requests"));
const Roles = lazy(() => import("./pages/admin/Roles"));
const Announcements = lazy(() => import("./pages/Announcements"));
const ApostleDavid = lazy(() => import("./pages/ApostleDavid"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const Login = lazy(() => import("./pages/auth/Login"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const BookAppointment = lazy(() => import("./pages/BookAppointment"));
const Care = lazy(() => import("./pages/Care"));
const Contact = lazy(() => import("./pages/Contact"));
const Counselling = lazy(() => import("./pages/Counselling"));
const EventDetail = lazy(() => import("./pages/EventDetail"));
const Events = lazy(() => import("./pages/Events"));
const EventRegistration = lazy(() => import("./pages/forms/EventRegistration"));
const MembershipApplication = lazy(() => import("./pages/forms/MembershipApplication"));
const PlanVisit = lazy(() => import("./pages/forms/PlanVisit"));
const RequestPrayer = lazy(() => import("./pages/forms/RequestPrayer"));
const ShareTestimony = lazy(() => import("./pages/forms/ShareTestimony"));
const Giving = lazy(() => import("./pages/Giving"));
const Leadership = lazy(() => import("./pages/Leadership"));
const Locations = lazy(() => import("./pages/Locations"));
const Devotionals = lazy(() => import("./pages/media/Devotionals"));
const Gallery = lazy(() => import("./pages/media/Gallery"));
const Live = lazy(() => import("./pages/media/Live"));
const Media = lazy(() => import("./pages/media/Media"));
const MediaDetail = lazy(() => import("./pages/media/MediaDetail"));
const Sermons = lazy(() => import("./pages/media/Sermons"));
const Membership = lazy(() => import("./pages/Membership"));
const Ministries = lazy(() => import("./pages/Ministries"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Prayer = lazy(() => import("./pages/Prayer"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Search = lazy(() => import("./pages/Search"));
const Shop = lazy(() => import("./pages/Shop"));
const SpiritualGuidance = lazy(() => import("./pages/SpiritualGuidance"));
const Terms = lazy(() => import("./pages/Terms"));
const Testimonies = lazy(() => import("./pages/Testimonies"));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="leadership" element={<Leadership />} />
        <Route path="leadership/apostle-david-owusu" element={<ApostleDavid />} />
        <Route path="ministries" element={<Ministries />} />
        <Route path="membership" element={<Membership />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="care" element={<Care />} />
        <Route path="locations" element={<Locations />} />
        <Route path="contact" element={<Contact />} />
        <Route path="events" element={<Events />} />
        <Route path="events/:eventId" element={<EventDetail />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="sermons" element={<Sermons />} />
        <Route path="prayer" element={<Prayer />} />
        <Route path="counselling" element={<Counselling />} />
        <Route path="giving" element={<Giving />} />
        <Route path="shop" element={<Shop />} />
        <Route path="search" element={<Search />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="events/:eventId/register" element={<EventRegistration />} />
        <Route path="membership/apply" element={<MembershipApplication />} />
        <Route path="visit" element={<PlanVisit />} />
        <Route path="prayer/request" element={<RequestPrayer />} />
        <Route path="spiritual-guidance" element={<SpiritualGuidance />} />
        <Route path="spiritual-guidance/:slotId" element={<BookAppointment />} />
        <Route path="testimonies" element={<Testimonies />} />
        <Route path="testimonies/share" element={<ShareTestimony />} />
        <Route path="sermons/:slug" element={<MediaDetail />} />
        <Route path="media" element={<Media />} />
        <Route path="live" element={<Live />} />
        <Route path="devotionals" element={<Devotionals />} />
        <Route path="devotionals/:slug" element={<MediaDetail />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<AccountOverview />} />
          <Route path="prayer" element={<PrayerRequests />} />
          <Route path="appointments" element={<Appointments />} />
          <Route path="events" element={<MyEvents />} />
          <Route path="membership" element={<MyMembership />} />
          <Route path="saved" element={<SavedMedia />} />
          <Route path="profile" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="admin" element={<Suspense fallback={null}><AdminLayout /></Suspense>}>
        <Route index element={<AdminOverview />} />
        <Route path="content" element={<AdminContent />} />
        <Route path="requests" element={<Requests />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="media" element={<AdminMedia />} />
        <Route path="media/:id" element={<MediaEditor />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="events/:eventId" element={<AdminEventDetail />} />
        <Route path="roles" element={<Roles />} />
        <Route path="audit" element={<AuditLog />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
