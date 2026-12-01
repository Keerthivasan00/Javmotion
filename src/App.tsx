import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/Home";
import { ComingSoonPage } from "./pages/ComingSoon";
import { LessonPage } from "./pages/LessonPage";
import { NotFoundPage } from "./pages/NotFound";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="practice" element={<ComingSoonPage id="practice" />} />
          <Route path="challenges" element={<ComingSoonPage id="challenges" />} />
          <Route path="cheatsheets" element={<ComingSoonPage id="cheatsheets" />} />
          <Route path=":slug" element={<LessonPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
