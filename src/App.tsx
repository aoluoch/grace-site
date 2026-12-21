import { Suspense } from "react";
import { lazyPage } from "./lib/lazyPage";
import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { SessionGuard } from "./components/SessionGuard";
import { Toaster } from "./components/Toaster";
import Home from "./pages/Home";

// Every other page loads on demand, which keeps the first visit small.
const About = lazyPage(() => import("./pages/About"));
const AccountLayout = lazyPage(() => import("./pages/account/AccountLayout"));
const Addresses = lazyPage(() => import("./pages/account/Addresses"));
const Appointments = lazyPage(() => import("./pages/account/Appointments"));
const GivingHistory = lazyPage(() => import("./pages/account/GivingHistory"));
const MyEvents = lazyPage(() => import("./pages/account/MyEvents"));
const MyMembership = lazyPage(() => import("./pages/account/MyMembership"));
const Notifications = lazyPage(() => import("./pages/account/Notifications"));
const Orders = lazyPage(() => import("./pages/account/Orders"));
const AccountOverview = lazyPage(() => import("./pages/account/Overview"));
const PrayerRequests = lazyPage(() => import("./pages/account/PrayerRequests"));
const Profile = lazyPage(() => import("./pages/account/Profile"));
const SavedMedia = lazyPage(() => import("./pages/account/SavedMedia"));
const AdminAppointments = lazyPage(() => import("./pages/admin/AdminAppointments"));
const AdminContent = lazyPage(() => import("./pages/admin/AdminContent"));
const AdminEventDetail = lazyPage(() => import("./pages/admin/AdminEventDetail"));
const AdminEvents = lazyPage(() => import("./pages/admin/AdminEvents"));
const AdminLayout = lazyPage(() => import("./pages/admin/AdminLayout"));
const AdminMedia = lazyPage(() => import("./pages/admin/AdminMedia"));
const AdminOverview = lazyPage(() => import("./pages/admin/AdminOverview"));
const AuditLog = lazyPage(() => import("./pages/admin/AuditLog"));
const CampaignEditor = lazyPage(() => import("./pages/admin/comms/CampaignEditor"));
const Campaigns = lazyPage(() => import("./pages/admin/comms/Campaigns"));
const Finance = lazyPage(() => import("./pages/admin/Finance"));
const MediaEditor = lazyPage(() => import("./pages/admin/MediaEditor"));
const ProfessionalHelpAdmin = lazyPage(() => import("./pages/admin/ProfessionalHelpAdmin"));
const RequestDetail = lazyPage(() => import("./pages/admin/RequestDetail"));
const Requests = lazyPage(() => import("./pages/admin/Requests"));
const Roles = lazyPage(() => import("./pages/admin/Roles"));
const AdminOrder = lazyPage(() => import("./pages/admin/shop/AdminOrder"));
const AdminOrders = lazyPage(() => import("./pages/admin/shop/AdminOrders"));
const AdminReviews = lazyPage(() => import("./pages/admin/shop/AdminReviews"));
const ImportProducts = lazyPage(() => import("./pages/admin/shop/ImportProducts"));
const ProductEditor = lazyPage(() => import("./pages/admin/shop/ProductEditor"));
const AdminCategories = lazyPage(() => import("./pages/admin/shop/Categories"));
const AdminProducts = lazyPage(() => import("./pages/admin/shop/Products"));
const ShopHome = lazyPage(() => import("./pages/admin/shop/ShopHome"));
const Stock = lazyPage(() => import("./pages/admin/shop/Stock"));
const StoreSettings = lazyPage(() => import("./pages/admin/shop/StoreSettings"));
const Announcements = lazyPage(() => import("./pages/Announcements"));
const ApostleDavid = lazyPage(() => import("./pages/ApostleDavid"));
const ForgotPassword = lazyPage(() => import("./pages/auth/ForgotPassword"));
const Login = lazyPage(() => import("./pages/auth/Login"));
const ResetPassword = lazyPage(() => import("./pages/auth/ResetPassword"));
const Signup = lazyPage(() => import("./pages/auth/Signup"));
const BookAppointment = lazyPage(() => import("./pages/BookAppointment"));
const Care = lazyPage(() => import("./pages/Care"));
const Contact = lazyPage(() => import("./pages/Contact"));
const Counselling = lazyPage(() => import("./pages/Counselling"));
const EventDetail = lazyPage(() => import("./pages/EventDetail"));
const Events = lazyPage(() => import("./pages/Events"));
const EventRegistration = lazyPage(() => import("./pages/forms/EventRegistration"));
const MembershipApplication = lazyPage(() => import("./pages/forms/MembershipApplication"));
const PlanVisit = lazyPage(() => import("./pages/forms/PlanVisit"));
const RequestPrayer = lazyPage(() => import("./pages/forms/RequestPrayer"));
const ShareTestimony = lazyPage(() => import("./pages/forms/ShareTestimony"));
const GiveOnline = lazyPage(() => import("./pages/GiveOnline"));
const Giving = lazyPage(() => import("./pages/Giving"));
const Leadership = lazyPage(() => import("./pages/Leadership"));
const Locations = lazyPage(() => import("./pages/Locations"));
const Devotionals = lazyPage(() => import("./pages/media/Devotionals"));
const Gallery = lazyPage(() => import("./pages/media/Gallery"));
const Live = lazyPage(() => import("./pages/media/Live"));
const Media = lazyPage(() => import("./pages/media/Media"));
const MediaDetail = lazyPage(() => import("./pages/media/MediaDetail"));
const Sermons = lazyPage(() => import("./pages/media/Sermons"));
const Membership = lazyPage(() => import("./pages/Membership"));
const Ministries = lazyPage(() => import("./pages/Ministries"));
const NotFound = lazyPage(() => import("./pages/NotFound"));
const Prayer = lazyPage(() => import("./pages/Prayer"));
const PrivacyPolicy = lazyPage(() => import("./pages/PrivacyPolicy"));
const ProfessionalHelp = lazyPage(() => import("./pages/ProfessionalHelp"));
const Roadmap = lazyPage(() => import("./pages/Roadmap"));
const Search = lazyPage(() => import("./pages/Search"));
const Cart = lazyPage(() => import("./pages/shop/Cart"));
const Catalogue = lazyPage(() => import("./pages/shop/Catalogue"));
const Checkout = lazyPage(() => import("./pages/shop/Checkout"));
const Payment = lazyPage(() => import("./pages/shop/Payment"));
const Policies = lazyPage(() => import("./pages/shop/Policies"));
const ProductPage = lazyPage(() => import("./pages/shop/ProductPage"));
const Shop = lazyPage(() => import("./pages/shop/Shop"));
const Wishlist = lazyPage(() => import("./pages/shop/Wishlist"));
const SpiritualGuidance = lazyPage(() => import("./pages/SpiritualGuidance"));
const Terms = lazyPage(() => import("./pages/Terms"));
const Testimonies = lazyPage(() => import("./pages/Testimonies"));
const Unsubscribe = lazyPage(() => import("./pages/Unsubscribe"));

export default function App() {
  return (
    <>
    <SessionGuard />
    <Toaster />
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
        <Route path="professional-help" element={<ProfessionalHelp />} />
        <Route path="giving" element={<Giving />} />
        <Route path="shop" element={<Shop />} />
        <Route path="shop/catalogue" element={<Catalogue />} />
        <Route path="shop/product/:slug" element={<ProductPage />} />
        <Route path="shop/policies" element={<Policies />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="payment" element={<Payment />} />
        <Route path="u/:token" element={<Unsubscribe />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="giving/online" element={<GiveOnline />} />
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
          <Route path="orders" element={<Orders />} />
          <Route path="giving" element={<GivingHistory />} />
          <Route path="addresses" element={<Addresses />} />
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
        <Route path="professional-help" element={<ProfessionalHelpAdmin />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="media" element={<AdminMedia />} />
        <Route path="media/:id" element={<MediaEditor />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="events/:eventId" element={<AdminEventDetail />} />
        <Route path="shop" element={<ShopHome />} />
        <Route path="shop/products" element={<AdminProducts />} />
        <Route path="shop/categories" element={<AdminCategories />} />
        <Route path="shop/products/:id" element={<ProductEditor />} />
        <Route path="shop/stock" element={<Stock />} />
        <Route path="shop/orders" element={<AdminOrders />} />
        <Route path="shop/orders/:id" element={<AdminOrder />} />
        <Route path="shop/reviews" element={<AdminReviews />} />
        <Route path="shop/import" element={<ImportProducts />} />
        <Route path="shop/settings" element={<StoreSettings />} />
        <Route path="finance" element={<Finance />} />
        <Route path="communications" element={<Campaigns />} />
        <Route path="communications/:id" element={<CampaignEditor />} />
        <Route path="roles" element={<Roles />} />
        <Route path="audit" element={<AuditLog />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </>
  );
}
