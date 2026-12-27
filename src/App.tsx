import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthRoute, RequireUser } from './app/guards';
import { Layout } from './app/Layout';
import { ScrollManager } from './app/ScrollManager';
import { FeedbackProvider } from './state/feedback';
import { GenresProvider } from './state/genres';
import { PreferencesProvider } from './state/preferences';
import { ReadingProvider } from './state/reading';
import { SessionProvider } from './state/session';
import { SocialProvider } from './state/social';

const Home = lazy(() => import('./pages/home/Home'));
const Explore = lazy(() => import('./pages/explore/Explore'));
const NovelDetail = lazy(() => import('./pages/novel/NovelDetail'));
const Reader = lazy(() => import('./pages/ChapterReader'));
const Library = lazy(() => import('./pages/library/Library'));
const PublicCollection = lazy(() => import('./pages/library/PublicCollection'));
const Forum = lazy(() => import('./pages/forum/Forum'));
const Elections = lazy(() => import('./pages/elections/Elections'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const Profile = lazy(() => import('./pages/profile/UserProfile'));
const AuthorStudio = lazy(() => import('./pages/studio/AuthorStudio'));
const ModDashboard = lazy(() => import('./pages/moderation/ModDashboard'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageRules = lazy(() => import('./pages/ManageRules'));
const Rules = lazy(() => import('./pages/ViewRules'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
    return <BrowserRouter useTransitions={false}>
        <PreferencesProvider><FeedbackProvider><SessionProvider><GenresProvider><SocialProvider><ReadingProvider>
            <ScrollManager />
            <Routes>
                <Route path="login" element={<AuthRoute mode="login" />} />
                <Route path="register" element={<AuthRoute mode="register" />} />
                <Route path="forgot-password" element={<AuthRoute mode="forgot-password" />} />
                <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="explore" element={<Explore />} />
                    <Route path="novel/:novelId" element={<NovelDetail />} />
                    <Route path="novel/:novelId/reader/:chapterIndex" element={<Reader />} />
                    <Route path="collection/:shareId" element={<PublicCollection />} />
                    <Route path="forum" element={<Forum />} />
                    <Route path="elections/:electionId?" element={<Elections />} />
                    <Route path="event/:eventId" element={<EventDetail />} />
                    <Route path="rules" element={<Rules />} />
                    <Route path="about" element={<About />} />
                    <Route path="profile/:username" element={<Profile />} />
                    <Route path="profile" element={<RequireUser><Profile /></RequireUser>} />
                    <Route path="library" element={<RequireUser><Library /></RequireUser>} />
                    <Route path="studio" element={<RequireUser><AuthorStudio /></RequireUser>} />
                    <Route path="mod-dashboard" element={<RequireUser roles={['moderator', 'admin']}><ModDashboard /></RequireUser>} />
                    <Route path="admin-dashboard" element={<RequireUser roles={['admin']}><AdminDashboard /></RequireUser>} />
                    <Route path="manage-rules" element={<RequireUser roles={['admin']}><ManageRules /></RequireUser>} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Routes>
        </ReadingProvider></SocialProvider></GenresProvider></SessionProvider></FeedbackProvider></PreferencesProvider>
    </BrowserRouter>;
}
