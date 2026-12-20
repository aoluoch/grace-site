import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import Home from "./pages/Home";

// Every other page loads on demand, which keeps the first visit small.
const About = lazy(() => import("./pages/About"));
const Announcements = lazy(() => import("./pages/Announcements"));
const ApostleDavid = lazy(() => import("./pages/ApostleDavid"));
const Care = lazy(() => import("./pages/Care"));
const Contact = lazy(() => import("./pages/Contact"));
const Counselling = lazy(() => import("./pages/Counselling"));
const EventDetail = lazy(() => import("./pages/EventDetail"));
const Events = lazy(() => import("./pages/Events"));
const Giving = lazy(() => import("./pages/Giving"));
const Leadership = lazy(() => import("./pages/Leadership"));
const Locations = lazy(() => import("./pages/Locations"));
const Membership = lazy(() => import("./pages/Membership"));
const Ministries = lazy(() => import("./pages/Ministries"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Prayer = lazy(() => import("./pages/Prayer"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Search = lazy(() => import("./pages/Search"));
const Sermons = lazy(() => import("./pages/Sermons"));
const Shop = lazy(() => import("./pages/Shop"));
const Terms = lazy(() => import("./pages/Terms"));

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
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
