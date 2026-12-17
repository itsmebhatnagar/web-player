import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AlbumPage } from "./pages/AlbumPage";
import { Artist } from "./pages/Artist";
import { CreatePlaylist } from "./pages/CreatePlaylist";
import { Devices } from "./pages/Devices";
import { History } from "./pages/History";
import { Home } from "./pages/Home";
import { Library } from "./pages/Library";
import { LikedSongs } from "./pages/LikedSongs";
import { Lyrics } from "./pages/Lyrics";
import { PlaylistPage } from "./pages/PlaylistPage";
import { PodcastPage } from "./pages/PodcastPage";
import { Podcasts } from "./pages/Podcasts";
import { Queue } from "./pages/Queue";
import { Radio } from "./pages/Radio";
import { Search } from "./pages/Search";
import { SearchResults } from "./pages/SearchResults";
import { Settings } from "./pages/Settings";
import { SignIn } from "./pages/SignIn";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/search/results" element={<SearchResults />} />
        <Route path="/library" element={<Library />} />
        <Route path="/liked" element={<LikedSongs />} />
        <Route path="/playlist/:id" element={<PlaylistPage />} />
        <Route path="/album/:id" element={<AlbumPage />} />
        <Route path="/artist/:id" element={<Artist />} />
        <Route path="/queue" element={<Queue />} />
        <Route path="/lyrics" element={<Lyrics />} />
        <Route path="/radio/:id" element={<Radio />} />
        <Route path="/podcasts" element={<Podcasts />} />
        <Route path="/podcast/:id" element={<PodcastPage />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/login" element={<SignIn />} />
        <Route path="/create-playlist" element={<CreatePlaylist />} />
        <Route path="/devices" element={<Devices />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
